from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from . import auth, catalog, trips

app = FastAPI(
    title="Гостим — аренда жилья",
    version="1.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)
for router in (auth.router, catalog.router, trips.router):
    app.include_router(router)


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, error: RequestValidationError):
    first = error.errors()[0]
    message = first.get("ctx", {}).get("error") or "Проверьте значения полей формы"
    return JSONResponse(status_code=422, content={"detail": str(message)})
