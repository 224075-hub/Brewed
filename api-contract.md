# API Contract: Demand Prediction API

**Owners:** Member 4 (builds the API) and Member 3 (calls the API)
**Status:** Proposed (change to "Agreed" once Member 3 approves the Pull Request)
**Last updated:** (date)

## Purpose

The Python API predicts how many cups of coffee a shop will sell in one day. The game (React) sends the price and bean type. The API replies with a number. The API does **not** read or write the database. It only predicts.

## Base URL

| Where | URL |
|---|---|
| Development | `http://localhost:8000` |
| Demo / production | (to be decided by Member 4) |

The frontend keeps the base URL in a `.env` variable, for example `VITE_API_URL`.

## Endpoints

### `POST /predict`

Predicts daily cups sold.

**Header (required)**

```
Authorization: Bearer <Supabase login token>
Content-Type: application/json
```

**Request body**

```json
{ "netPrice": 3.50, "beanType": "arabica" }
```

| Field | Type | Rule |
|---|---|---|
| `netPrice` | number | Ringgit (RM) per cup **after** the voucher. Between 1.00 and 7.30 |
| `beanType` | string | Exactly one of: `arabica`, `house_blend`, `robusta` (lowercase) |

**Success reply (200)**

```json
{ "predictedCups": 520 }
```

| Field | Type | Rule |
|---|---|---|
| `predictedCups` | integer | Whole number, 0 or more |

**Error replies**

| Code | Meaning | Example reply |
|---|---|---|
| 401 | Token missing or invalid | `{ "detail": "Invalid or missing token" }` |
| 422 | Bad input (price out of range, unknown bean type, missing field) | `{ "detail": "netPrice must be between 1.00 and 7.30" }` |
| 500 | Server or model error | `{ "detail": "Prediction failed" }` |

### `GET /health`

Checks the server is awake. No token needed.

```json
{ "status": "ok" }
```

## Example call

```
curl -X POST http://localhost:8000/predict \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"netPrice": 3.50, "beanType": "arabica"}'
```

## Rules both sides follow

- **Currency is ringgit (RM).** The model was trained on prices converted from rupiah at a fixed rate (see `model_info.json`). Nobody converts currency anywhere else.
- **Send the price after the voucher.** `netPrice = voucherOn ? price * (1 - voucherPct) : price`. The game (Member 3) calculates this. The API does not apply vouchers.
- **Stay inside the price range.** The model has only seen net prices from about RM 0.94 to 7.30. The API rejects values outside RM 1.00 to 7.30.
- **Fallback (Member 3).** If the API returns anything other than 200, or takes longer than about 5 seconds, the game uses the simple fallback formula so it never crashes. *(To confirm with Member 3.)*
- **The API remembers nothing between requests** (stateless). Every request carries its own token.

## Bean type codes

| Code (used in the contract) | Name in the dataset |
|---|---|
| `arabica` | 100% Arabica Specialty |
| `house_blend` | House Blend 70-30 |
| `robusta` | Robusta Blend Commercial |

## Changing this contract

1. Tell the other owner **before** changing anything (a renamed field, a new code, a new error).
2. Make the change in a Pull Request that edits this file.
3. The other owner approves it before it is merged.
4. Add a line to the changelog below.

## Changelog

| Date | Change | By |
|---|---|---|
| (date) | First version | Member 4 |
