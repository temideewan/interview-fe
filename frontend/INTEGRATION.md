# Integration Guide

## Backend API Reference

Base URL: `http://localhost:3000`

---

### Settings

#### `GET /api/v1/settings`

Returns the current settings object. Values are randomized on each call and stored server-side — the same object is used when validating appraisal submission.

**Response**
```json
{
  "has_core_value": true,
  "has_exceptional": false,
  "appraisal_settings": {
    "objective_is_required": true,
    "objective_comment_is_required": false,
    "core_value_is_required": true
  }
}
```

Call this once at the start of the appraisal flow to determine which steps to show and what validation rules apply.

---

### Appraisal

#### `GET /api/v1/appraisals/:id`

Returns the full appraisal object including objectives, core values, exceptional achievements, and remark.

**Response**
```json
{
  "id": "appraisal-1",
  "title": "Annual Performance Appraisal 2025",
  "status": "pending",
  "objective": [
    { "id": "obj-1", "title": "...", "description": "...", "value": 0, "comment": "" }
  ],
  "core_value": [
    { "id": "cv-1", "title": "...", "description": "...", "value": "", "comment": "" }
  ],
  "exceptional": [],
  "remark": ""
}
```

---

#### `PATCH /api/v1/appraisals/:id/objectives/:objectiveId`

Updates the `value` and/or `comment` on a single objective.

**Request body** (all fields optional)
```json
{ "value": 4, "comment": "Exceeded expectations" }
```

**Response** — full updated appraisal object.

---

#### `PATCH /api/v1/appraisals/:id/core-values/:coreValueId`

Updates the `value` and/or `comment` on a single core value.

**Request body** (all fields optional)
```json
{ "value": "Consistently demonstrated", "comment": "Led cross-team initiatives" }
```

**Response** — full updated appraisal object.

---

### Exceptional Achievements

#### `GET /api/v1/appraisals/:id/exceptional`

Returns the list of exceptional achievements for the appraisal.

**Response**
```json
[
  { "id": "uuid", "title": "...", "description": "...", "value": "..." }
]
```

---

#### `POST /api/v1/appraisals/:id/exceptional`

Creates a new exceptional achievement under the appraisal.

**Request body**
```json
{ "title": "...", "description": "...", "value": "..." }
```

**Response** `201` — the created exceptional achievement object.

---

#### `PATCH /api/v1/appraisals/:id/exceptional/:exceptionalId`

Updates an existing exceptional achievement.

**Request body** (all fields optional)
```json
{ "title": "...", "description": "...", "value": "..." }
```

**Response** — the updated exceptional achievement object.

---

#### `DELETE /api/v1/appraisals/:id/exceptional/:exceptionalId`

Deletes a single exceptional achievement by its id.

**Response** `204 No Content`

---

### Submit

#### `POST /api/v1/appraisals/:id/submit`

Validates the appraisal against the current settings and marks it as completed if valid.

**Validation rules (driven by settings)**

| Setting | Rule enforced |
|---|---|
| `appraisal_settings.objective_is_required` | Every objective must have `value > 0` |
| `appraisal_settings.objective_comment_is_required` | Every objective must have a non-empty comment |
| `has_core_value && appraisal_settings.core_value_is_required` | Every core value must have a non-empty value |
| Always | `remark` must be non-empty |

**Response on success** — full updated appraisal with `status: "completed"`.

**Response on failure** `400`
```json
{
  "errors": ["Objective \"...\" requires a value greater than 0"],
  "settings_used": { ... }
}
```

**Response if already submitted** `409`
```json
{ "error": "Appraisal has already been submitted" }
```

---

## Appraisal Flow — Multi-Step Form

The appraisal is a linear multi-step form. The **first step is always Objectives** and the **last step is always Remarks**. The steps in between are conditionally shown based on the settings fetched at the start of the flow.

### Step order

```
1. Objectives          (always shown)
2. Core Values         (shown if settings.has_core_value === true)
3. Exceptional         (shown if settings.has_exceptional === true)
4. Remarks             (always shown)
```

### Implementation instructions

**1. Fetch settings on mount**

Before rendering the form, call `GET /api/v1/settings` and store the result. Use it to build the ordered list of steps the user will navigate through.

**2. Build the step list dynamically**

```ts
const steps = ['objectives']
if (settings.has_core_value) steps.push('core_values')
if (settings.has_exceptional) steps.push('exceptional')
steps.push('remarks')
```

**3. Objectives step**

- Display each objective's `title` and `description`.
- Allow the user to enter a numeric `value` (must be > 0 if `objective_is_required` is true).
- Allow the user to enter a `comment` (required if `objective_comment_is_required` is true).
- On change, call `PATCH /api/v1/appraisals/:id/objectives/:objectiveId` to persist each update.

**4. Core Values step** *(conditional)*

- Display each core value's `title` and `description`.
- Allow the user to enter a text `value` (required if `core_value_is_required` is true).
- Allow the user to enter a `comment`.
- On change, call `PATCH /api/v1/appraisals/:id/core-values/:coreValueId`.

**5. Exceptional Achievements step** *(conditional)*

- Display the list of existing exceptional achievements.
- Allow the user to add new ones via `POST /api/v1/appraisals/:id/exceptional`.
- Allow editing existing ones via `PATCH /api/v1/appraisals/:id/exceptional/:exceptionalId`.
- Allow deleting via `DELETE /api/v1/appraisals/:id/exceptional/:exceptionalId`.

**6. Remarks step**

- A single free-text field bound to the appraisal's `remark`.
- Persist it by calling `PATCH` on the appraisal or hold it locally and send on submit.
- This is always required — do not allow submission with an empty remark.

**7. Submission**

On the final step, call `POST /api/v1/appraisals/:id/submit`. If the response is `400`, display the `errors` array to the user. If `200`, transition to a success/confirmation screen.

> Note: The server validates against the settings it has in memory (the last object returned by `GET /api/v1/settings`). Make sure settings are fetched before the flow begins so the client-side step list and server-side validation are in sync.
