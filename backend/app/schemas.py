from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field

Kind = Literal["Квартира", "Дом", "Домик", "Студия"]
Amenity = Literal["Wi-Fi", "Кухня", "Парковка", "Кондиционер", "Балкон", "Камин"]
Photo = Literal["cabin", "loft", "chalet", "studio", "villa", "flat", "room"]
Name = Annotated[str, Field(min_length=2, max_length=80)]


class Form(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")


class Login(BaseModel):
    email: EmailStr = Field(max_length=254)
    password: str = Field(min_length=1, max_length=128)


class Register(Login):
    name: Name
    password: str = Field(min_length=8, max_length=128)


class Profile(Form):
    name: Name
    bio: str = Field(max_length=1000)


class ListingInput(Form):
    title: str = Field(min_length=3, max_length=100)
    city: Name
    address: str = Field(min_length=3, max_length=150)
    kind: Kind
    price: int = Field(ge=1, le=1000000)
    capacity: int = Field(ge=1, le=30)
    description: str = Field(min_length=10, max_length=4000)
    amenities: list[Amenity] = Field(max_length=6)
    image: Photo
