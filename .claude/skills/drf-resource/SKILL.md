---
name: drf-resource
description: Add a new user-owned CRUD resource to the Reselly Django backend (model, serializer, AllX/AnX APIViews, urls, numbered tests) in the ecom_proj style. Use when creating research_app, inventory_app, or any new resource.
---

# Add an owner-scoped CRUD resource

Follow this exactly; match `backend/user_app` style (2-space indent, `APIView`, `status as s`).

1. `python manage.py startapp <name>_app` inside `backend/`; add to `INSTALLED_APPS` and `reselly_proj/urls.py` as `api/v1/<plural>/`.
2. **models.py**: `owner = ForeignKey(settings.AUTH_USER_MODEL, related_name='<plural>', on_delete=CASCADE)` + the fields. Use `DecimalField(max_digits=10, decimal_places=2)` for money.
3. **serializers.py**: `ModelSerializer`; `owner` is `read_only`; validate money >= 0; computed fields (e.g. `estimated_profit`) via `SerializerMethodField` or server-side on save.
4. **views.py** (both with `TokenAuthentication` + `IsAuthenticated`):
   - `AllX`: `get` -> list only `Model.objects.filter(owner=request.user).order_by('id')` (200, support `?category=`/`?status=` filters); `post` -> validate, `save(owner=request.user)` -> 201.
   - `AnX`: `get_object_or_404(Model, id=x_id, owner=request.user)`; `get` 200, `put`/`patch` (`partial=True` for patch) 200, `delete` 204. Other users' objects -> 404.
5. **urls.py**: `path('', AllX.as_view())`, `path('<int:x_id>/', AnX.as_view())`.
6. **Tests** `backend/tests/test_NN_<what>.py` (continue numbering): list, create, get one, patch, put, delete, 401 without token, 404 for another user's object, 400 for bad data, list shows only own items.
7. **Frontend**: axios service in `frontend/src/api/<plural>.js` (token header from auth context) + page with list/create/edit/delete UI. Every CRUD op must be reachable from the UI.
8. Run the `api-reviewer` agent, then `test-runner`.
