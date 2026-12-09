from fastapi import FastAPI

app = FastAPI(
    title="Гостим — аренда жилья",
    version="1.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)
