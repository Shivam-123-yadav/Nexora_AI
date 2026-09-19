import io
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.documents.models import Document
from apps.documents.services import extract_document
from apps.documents.tasks import process_document_task
from apps.projects.models import Project
from apps.users.models import User


class DocumentUploadAndProcessingTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="documents@example.com", password="pass12345", name="Documents")
        self.other_user = User.objects.create_user(email="other-documents@example.com", password="pass12345", name="Other")
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def upload(self, name="notes.txt", content=b"Alpha beta gamma", project_id=None):
        data = {"file": SimpleUploadedFile(name, content, content_type="text/plain")}
        if project_id:
            data["projectId"] = str(project_id)
        return self.client.post("/api/documents", data, format="multipart")

    @patch("apps.documents.views.process_document")
    def test_successful_upload_preserves_user_project_and_response_shape(self, process):
        project = Project.objects.create(owner=self.user, name="Private project")

        response = self.upload(project_id=project.id)

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        document = Document.objects.get()
        self.assertEqual(document.user, self.user)
        self.assertEqual(document.project, project)
        self.assertEqual(document.status, "Processing")
        self.assertEqual(set(response.data), {"id", "name", "type", "size", "uploadedAt", "status", "projectId"})
        process.assert_called_once_with(document)

    def test_invalid_empty_and_oversized_files_are_rejected(self):
        self.assertEqual(self.upload("notes.exe", b"content").status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(self.upload("empty.txt", b"").status_code, status.HTTP_400_BAD_REQUEST)
        oversized = b"x" * (25 * 1024 * 1024 + 1)
        self.assertEqual(self.upload("large.txt", oversized).status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Document.objects.count(), 0)

    def test_user_and_project_access_isolation(self):
        project = Project.objects.create(owner=self.user, name="Private project")
        response = self.upload(project_id=project.id)
        document_id = response.data["id"]

        self.client.force_authenticate(self.other_user)
        self.assertEqual(self.client.get(f"/api/documents/{document_id}").status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(self.client.get("/api/documents").data["count"], 0)
        self.assertEqual(
            self.client.post("/api/documents", {"file": SimpleUploadedFile("other.txt", b"x"), "projectId": str(project.id)}, format="multipart").status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_text_csv_docx_and_xlsx_extraction(self):
        from docx import Document as WordDocument
        from openpyxl import Workbook

        fixtures = {
            "notes.txt": b"plain text",
            "rows.csv": b"name,value\nalpha,1\n",
        }
        word = WordDocument()
        word.add_paragraph("docx text")
        word_buffer = io.BytesIO()
        word.save(word_buffer)
        fixtures["notes.docx"] = word_buffer.getvalue()

        workbook = Workbook()
        sheet = workbook.active
        sheet.append(["name", "value"])
        sheet.append(["xlsx text", 2])
        workbook_buffer = io.BytesIO()
        workbook.save(workbook_buffer)
        fixtures["rows.xlsx"] = workbook_buffer.getvalue()

        for name, content in fixtures.items():
            document = Document.objects.create(
                user=self.user,
                name=name,
                file=SimpleUploadedFile(name, content),
                type=name.rsplit(".", 1)[-1].upper(),
            )
            text, metadata = extract_document(document)
            self.assertTrue(text)
            self.assertEqual(metadata["filename"], name)
            self.assertEqual(metadata["size_bytes"], len(content))

    def test_corrupt_file_gets_failed_status_without_internal_error(self):
        document = Document.objects.create(
            user=self.user,
            name="broken.pdf",
            file=SimpleUploadedFile("broken.pdf", b"not a pdf"),
            type="PDF",
        )

        result = process_document_task.apply(args=[str(document.id)], retries=3)

        self.assertTrue(result.successful())
        document.refresh_from_db()
        self.assertEqual(document.status, "Failed")
        self.assertEqual(document.metadata, {"error": "Document processing failed."})

    def test_processing_is_idempotent_on_retry(self):
        document = Document.objects.create(
            user=self.user,
            name="retry.txt",
            file=SimpleUploadedFile("retry.txt", b"retry-safe text"),
            type="TXT",
        )

        process_document_task.apply(args=[str(document.id)])
        with patch("apps.documents.services.extract_document") as extract:
            process_document_task.apply(args=[str(document.id)])

        extract.assert_not_called()
        document.refresh_from_db()
        self.assertEqual(document.status, "Ready")
        self.assertEqual(document.extracted_text, "retry-safe text")