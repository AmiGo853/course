from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import ARRAY

revision = "001"
down_revision = None


def upgrade():
    op.create_table(
        "users",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String(80), nullable=False),
        sa.Column("email", sa.String(254), unique=True, nullable=False),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("bio", sa.Text, nullable=False),
    )
    op.create_table(
        "listings",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("owner_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("title", sa.String(100), nullable=False),
        sa.Column("city", sa.String(80), nullable=False),
        sa.Column("address", sa.String(150), nullable=False),
        sa.Column("kind", sa.String(30), nullable=False),
        sa.Column("price", sa.Integer, nullable=False),
        sa.Column("capacity", sa.Integer, nullable=False),
        sa.Column("amenities", ARRAY(sa.String), nullable=False),
        sa.Column("description", sa.Text, nullable=False),
        sa.Column("image", sa.String(40), nullable=False),
        sa.Column("archived", sa.Boolean, nullable=False),
        sa.CheckConstraint("price > 0 AND capacity > 0"),
    )
    op.create_table(
        "bookings",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
        sa.Column(
            "listing_id", sa.Integer, sa.ForeignKey("listings.id"), nullable=False
        ),
        sa.Column("arrival", sa.Date, nullable=False),
        sa.Column("departure", sa.Date, nullable=False),
        sa.Column("guests", sa.Integer, nullable=False),
        sa.Column("total", sa.Integer, nullable=False),
        sa.Column("cancelled", sa.Boolean, nullable=False),
        sa.CheckConstraint("departure > arrival AND guests > 0 AND total > 0"),
    )
    op.create_index("ix_bookings_listing_id", "bookings", ["listing_id"])
    op.create_table(
        "favorites",
        sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id"), primary_key=True),
        sa.Column(
            "listing_id", sa.Integer, sa.ForeignKey("listings.id"), primary_key=True
        ),
    )
    op.create_table(
        "reviews",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column(
            "listing_id", sa.Integer, sa.ForeignKey("listings.id"), nullable=False
        ),
        sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("rating", sa.Integer, nullable=False),
        sa.Column("text", sa.Text, nullable=False),
        sa.Column("created", sa.Date, nullable=False),
        sa.UniqueConstraint("user_id", "listing_id"),
        sa.CheckConstraint("rating BETWEEN 1 AND 5"),
    )


def downgrade():
    for table in ("reviews", "favorites", "bookings", "listings", "users"):
        op.drop_table(table)
