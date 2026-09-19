from unittest.mock import Mock, patch

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile

from apps.conversations.models import ChatThread
from apps.documents.models import Document
from apps.users.models import User
from apps.conversations.services import request_ai_reply


@pytest.mark.django_db
@patch("apps.conversations.services.httpx.post")
def test_request_ai_reply_indexes_document_before_asking(mock_post):
    user = User.objects.create_user(email="docchat@example.com", password="supersecret1", name="Doc Chat")
    thread = ChatThread.objects.create(user=user, title="Document chat")
    document = Document.objects.create(
        user=user,
        name="notes.txt",
        file=SimpleUploadedFile("notes.txt", b"Alpha beta gamma", content_type="text/plain"),
        type="TXT",
    )

    mock_post.side_effect = [
        Mock(status_code=200, json=lambda: {"chunks_indexed": 2}),
        Mock(status_code=200, json=lambda: {"answer": "This is in the file"}),
    ]

    reply, source = request_ai_reply(thread, "What is in the file?", document=document)

    assert reply == "This is in the file"
    assert source is None
    assert mock_post.call_count == 2
    assert mock_post.call_args_list[0].args[0].endswith(f"/documents/{document.id}/index")
    assert mock_post.call_args_list[1].args[0].endswith(f"/documents/{document.id}/ask")
