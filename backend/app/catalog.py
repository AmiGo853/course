from typing import Annotated
from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session, selectinload
from .auth import DB, Member
from .models import Favorite, Listing
from .schemas import Amenity, Kind, ListingInput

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


def active_listing(db: Session, key: int, lock: bool = False) -> Listing:
    query = select(Listing).where(Listing.id == key, Listing.archived.is_(False))
    item = db.scalar(query.with_for_update() if lock else query)
    if not item:
        raise HTTPException(404, "Объявление снято с публикации или не найдено")
    return item


def require_owner(owner: int, current: int) -> None:
    if owner != current:
        raise HTTPException(403, "Только владелец может изменить эту запись")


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


@router.get("/me/listings")
def mine(db: DB, user: Member) -> list[dict]:
    return listing_rows(
        db,
        select(Listing)
        .where(Listing.owner_id == user.id, Listing.archived.is_(False))
        .order_by(Listing.id.desc()),
    )


@router.get("/listings/{key}")
def listing(key: int, db: DB) -> dict:
    return listing_view(active_listing(db, key))


@router.post("/listings", status_code=201)
def create_listing(data: ListingInput, db: DB, user: Member) -> dict:
    item = Listing(**data.model_dump(), owner_id=user.id)
    db.add(item)
    db.commit()
    return listing_view(item)


@router.put("/listings/{key}")
def update_listing(key: int, data: ListingInput, db: DB, user: Member) -> dict:
    item = active_listing(db, key, lock=True)
    require_owner(item.owner_id, user.id)
    for field, value in data.model_dump().items():
        setattr(item, field, value)
    db.commit()
    return listing_view(item)


@router.delete("/listings/{key}", status_code=204)
def remove_listing(key: int, db: DB, user: Member):
    item = active_listing(db, key, lock=True)
    require_owner(item.owner_id, user.id)
    item.archived = True
    db.commit()


@router.get("/me/favorites")
def favorites(db: DB, user: Member) -> list[dict]:
    return listing_rows(
        db,
        select(Listing)
        .join(Favorite)
        .where(Favorite.user_id == user.id, Listing.archived.is_(False))
        .order_by(Listing.id),
    )


@router.put("/me/favorites/{key}", status_code=204)
def add_favorite(key: int, db: DB, user: Member):
    active_listing(db, key)
    db.execute(
        insert(Favorite)
        .values(user_id=user.id, listing_id=key)
        .on_conflict_do_nothing()
    )
    db.commit()


@router.delete("/me/favorites/{key}", status_code=204)
def remove_favorite(key: int, db: DB, user: Member):
    item = db.get(Favorite, (user.id, key))
    if item:
        db.delete(item)
        db.commit()
