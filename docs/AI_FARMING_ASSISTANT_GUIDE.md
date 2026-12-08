# AI Digital Farming Assistant — Architecture, API, Testing & Deployment Guide

## 1. Impact Analysis & Integration Summary
The **AI Digital Farming Assistant** extends the existing **AgriConnect** Farmer-to-Buyer Marketplace (`d:\formerconnect`) and Mobile App (`D:\agriconnect app`) as a standalone modular subsystem with zero disruption to marketplace workflows:
- **Reuses existing tables**: `usr_user_mst`, `farmer_profile_t`, `farmer_farm_details_t`, `mst_products`, `mst_product_variety`, `mst_district`, `mst_mandal`, `mst_village`, `notification_t`, and `admin_action_log_t`.
- **Reuses existing auth & RBAC**: `authenticate`, `optionalAuth`, and `requireRole('ADMIN', 'FIELD_COORDINATOR')` JWT middleware, extended for registered `agri_expert_master` users.
- **Additive Schema Migration (`002`)**: Adds the 15 domain tables via [002_ai_farming_assistant_sqlite.sql](file:///d:/formerconnect/server/database/migrations/002_ai_farming_assistant_sqlite.sql) and [002_ai_farming_assistant.sql](file:///d:/formerconnect/server/database/migrations/002_ai_farming_assistant.sql) plus curated verified baseline master data ([seed_ai_master.js](file:///d:/formerconnect/server/database/seed_ai_master.js)).
- **Multilingual Support**: Supports **Telugu (`te`)**, **English (`en`)**, and **Hindi (`hi`)** across frontend i18n, AI responses, weather advisories, and voice assistant.

---

## 2. Database Tables Added (`Migration 002`)
1. `crop_disease_master`
2. `crop_pest_master`
3. `crop_nutrient_deficiency_master`
4. `ai_disease_reports`
5. `ai_disease_predictions`
6. `ai_pest_reports`
7. `ai_nutrient_reports`
8. `fertilizer_advisories`
9. `weather_alerts`
10. `farmer_crop_alerts`
11. `agri_expert_master`
12. `expert_consultation_requests` (`Submitted`, `Under Review`, `Additional Information Required`, `Expert Responded`, `Resolved`)
13. `expert_consultation_responses`
14. `ai_chat_history`
15. `agri_knowledge_base`

Run migrations & seeders:
```bash
npm --prefix server run migrate
```

---

## 3. Environment Configuration Guide

### Backend (`server/.env`)
| Variable | Default / Example | Purpose |
|---|---|---|
| `OTP_REQUIRED` | `false` | `false` enables direct mobile login; set `true` when SMS OTP verification is active |
| `AI_SERVICE_URL` | `http://localhost:8000` | URL of Python FastAPI AI microservice |
| `AI_CONFIDENCE_THRESHOLD` | `0.65` | Confidence threshold below which definitive diagnoses are blocked and expert review is requested |
| `WEATHER_API_URL` | `https://api.open-meteo.com/v1/forecast` | Live weather forecast API endpoint |
| `OPENWEATHER_API_KEY` | *(optional)* | Optional OpenWeatherMap key; falls back to Open-Meteo if blank |

### Python AI Microservice (`ai-service/.env`)
| Variable | Example | Purpose |
|---|---|---|
| `MODEL_WEIGHTS_PATH` | `./models/crop_vision_resnet50.pt` | TorchScript `.pt` PyTorch crop disease/pest/nutrient classifier weights |
| `MODEL_LABELS_PATH` | `./models/labels.json` | Ordered JSON list of labels matching `model_label` in master tables |
| `CONFIDENCE_THRESHOLD` | `0.65` | Safety gate threshold |
| `GEMINI_API_KEY` / `OPENAI_API_KEY` | *(optional)* | Enables LLM-generated natural-language Telugu/Hindi/English explanations grounded in `agri_knowledge_base` |

> **Zero-Dummy-Prediction Policy**: If `MODEL_WEIGHTS_PATH` or the Python microservice is not configured/running, the system never fabricates simulated image diagnoses or synthetic confidence numbers. Photos are safely persisted with `requiresExpertReview: true` and an explicit notice directing the farmer to submit the case to an Agricultural Expert.

---

## 4. REST API Endpoints (`/api/ai-farming/*`)
All protected endpoints accept standard `Authorization: Bearer <jwt>` and `Accept-Language: te|en|hi`.

- `GET /api/ai-farming/meta` — AI service status, masters (`diseases`, `pests`, `deficiencies`, `experts`, `weatherRules`), soil/stage options.
- `POST /api/ai-farming/disease-detection` (`multipart/form-data`: `image`, `productId`, `cropStage`, `symptoms`, `language`)
- `POST /api/ai-farming/pest-identification` (`multipart/form-data`: `image`, `productId`, `symptoms`, `language`)
- `POST /api/ai-farming/nutrient-analysis` (`multipart/form-data`: `image`, `productId`, `cropStage`, `soilType`, `symptoms`, `language`)
- `POST /api/ai-farming/fertilizer-advisory` (`productId`, `varietyId`, `cropStage`, `soilType`, `soilTestN/P/K`, `cultivationAreaAcres`, `irrigationMethod`, `language`)
- `GET /api/ai-farming/weather` (`lat`, `lng`, `districtId`, `language`) — Returns `observedWeather` + `weeklyForecast` strictly separated from `aiRiskPredictions`.
- `GET /api/ai-farming/crop-alerts` & `POST /api/ai-farming/crop-alerts/:id/ack`
- `POST /api/ai-farming/assistant/chat` (`query`, `language`, `inputMode`, `productId`) & `GET /api/ai-farming/assistant/chat`
- `GET /api/ai-farming/reports` — Farmer history (`diseaseReports`, `pestReports`, `nutrientReports`, `fertilizerAdvisories`).
- `POST /api/ai-farming/expert-consultation` (`multipart/form-data` with up to 3 `photos`, `issueTitle`, `issueDescription`, `relatedReportType`, `relatedReportId`)
- `GET /api/ai-farming/expert-consultation` — Farmer sees own requests; Expert/Coordinator/Admin sees full queue.
- `POST /api/ai-farming/expert-consultation/respond` — Expert/Coordinator/Admin updates status and verified diagnosis/treatment.
- Admin routes (`/api/ai-farming/admin/analytics`, `/knowledge-base`, `/experts`, `/diseases`, `/alert-rules`, `/predictions/:id/review`).

---

## 5. Running & Testing

### Backend + Database
```bash
npm --prefix server run migrate
npm --prefix server test
npm --prefix server run start
```

### Web Client
```bash
npm --prefix client run build
npm --prefix client run dev
```

### Python AI Microservice (Optional ML + LLM Runtime)
```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
pytest
uvicorn app.main:app --host 0.0.0.0 --port 8000
```
Docker alternative:
```bash
docker build -t agriconnect-ai ./ai-service
docker run -p 8000:8000 --env-file ./ai-service/.env agriconnect-ai
```
