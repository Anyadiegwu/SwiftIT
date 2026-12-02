from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "chat_message_documents",
        sa.Column("message_id", sa.Uuid(), nullable=False),
        sa.Column("document_id", sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(
            ["message_id"],
            ["chat_messages.id"],
            name=op.f("fk_chat_message_documents_message_id_chat_messages"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["document_id"],
            ["chat_documents.id"],
            name=op.f("fk_chat_message_documents_document_id_chat_documents"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint(
            "message_id", "document_id", name=op.f("pk_chat_message_documents")
        ),
    )

    messages = sa.table(
        "chat_messages",
        sa.column("id", sa.Uuid()),
        sa.column("session_id", sa.Uuid()),
        sa.column("position", sa.Integer()),
        sa.column("role", sa.String()),
        sa.column("created_at", sa.DateTime(timezone=True)),
    )
    documents = sa.table(
        "chat_documents",
        sa.column("id", sa.Uuid()),
        sa.column("session_id", sa.Uuid()),
        sa.column("created_at", sa.DateTime(timezone=True)),
    )
    links = sa.table(
        "chat_message_documents",
        sa.column("message_id", sa.Uuid()),
        sa.column("document_id", sa.Uuid()),
    )
    ranked_matches = (
        sa.select(
            messages.c.id.label("message_id"),
            documents.c.id.label("document_id"),
            sa.func.row_number()
            .over(
                partition_by=documents.c.id,
                order_by=(messages.c.created_at, messages.c.position),
            )
            .label("match_rank"),
        )
        .select_from(
            documents.join(
                messages,
                sa.and_(
                    messages.c.session_id == documents.c.session_id,
                    messages.c.role == "user",
                    messages.c.created_at >= documents.c.created_at,
                ),
            )
        )
        .subquery()
    )
    op.get_bind().execute(
        sa.insert(links).from_select(
            ["message_id", "document_id"],
            sa.select(
                ranked_matches.c.message_id,
                ranked_matches.c.document_id,
            ).where(ranked_matches.c.match_rank == 1),
        )
    )


def downgrade() -> None:
    op.drop_table("chat_message_documents")
