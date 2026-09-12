from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [("support", "0002_rename_support_tic_status_0b9e6a_idx_support_tic_status_4b5f5b_idx_and_more")]

    operations = [
        migrations.RunSQL(
            sql="""
            CREATE TABLE IF NOT EXISTS support_tickets (
                id uuid NOT NULL PRIMARY KEY,
                subject varchar(200) NOT NULL,
                description text NOT NULL,
                category varchar(30) NOT NULL,
                priority varchar(10) NOT NULL,
                status varchar(20) NOT NULL,
                created_at timestamp with time zone NOT NULL,
                updated_at timestamp with time zone NOT NULL,
                user_id uuid NOT NULL,
                assigned_admin_id uuid NULL
            );
            CREATE TABLE IF NOT EXISTS support_ticket_messages (
                id uuid NOT NULL PRIMARY KEY,
                message text NOT NULL,
                attachment_reference varchar(500) NOT NULL,
                created_at timestamp with time zone NOT NULL,
                sender_id uuid NOT NULL,
                ticket_id uuid NOT NULL
            );
            CREATE INDEX IF NOT EXISTS support_tickets_status_priority_updated ON support_tickets (status, priority, updated_at);
            CREATE INDEX IF NOT EXISTS support_tickets_user_created ON support_tickets (user_id, created_at);
            CREATE INDEX IF NOT EXISTS support_ticket_messages_ticket_created ON support_ticket_messages (ticket_id, created_at);
            """,
            reverse_sql=migrations.RunSQL.noop,
        ),
    ]
