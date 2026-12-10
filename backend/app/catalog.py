from typing import Annotated
from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload
from .auth import DB
from .models import Listing
from .schemas import Amenity, Kind

router = APIRouter(prefix="/api")


def listing_view(item: Listing) -> dict:
    return {
        **{
            k: getattr(item, k)
            for k in (
                "id",
                "owner_id",
                "title",
                "city",
                "address",
                "kind",
                "price",
                "capacity",
                "amenities",
                "description",
                "image",
                "archived",
            )
        },
        "host": item.owner.name,
    }


def active_listing(db: Session, key: int) -> Listing:
    query = select(Listing).where(Listing.id == key, Listing.archived.is_(False))
    item = db.scalar(query)
    if not item:
        raise HTTPException(404, "Объявление снято с публикации или не найдено")
    return item


def listing_rows(db: Session, query) -> list[dict]:
    query = query.options(selectinload(Listing.owner))
    return [listing_view(item) for item in db.scalars(query)]


@router.get("/listings")
def listings(
    db: DB,
    q: Annotated[str, Query(max_length=100)] = "",
    kind: Kind | None = None,
    guests: Annotated[int, Query(ge=1, le=30)] = 1,
    min_price: Annotated[int, Query(ge=0)] = 0,
    max_price: Annotated[int | None, Query(ge=0)] = None,
    amenities: Annotated[list[Amenity] | None, Query()] = None,
) -> list[dict]:
    query = select(Listing).where(
        Listing.archived.is_(False),
        Listing.capacity >= guests,
        Listing.price >= min_price,
    )
    if max_price is not None:
        if max_price < min_price:
            raise HTTPException(422, "Максимальная цена меньше минимальной")
        query = query.where(Listing.price <= max_price)
    if q.strip():
        query = query.where(
            or_(
                *(
                    column.icontains(q.strip(), autoescape=True)
                    for column in (Listing.city, Listing.address, Listing.title)
                )
            )
        )
    if kind:
        query = query.where(Listing.kind == kind)
    if amenities:
        query = query.where(Listing.amenities.contains(amenities))
    return listing_rows(db, query.order_by(Listing.id))


@router.get("/listings/{key}")
def listing(key: int, db: DB) -> dict:
    return listing_view(active_listing(db, key))
