# Nexora AI

Nexora AI ek multi-model AI orchestration platform ka foundation hai, jahan ek hi workspace se user research, coding, writing, documents, aur agent-based workflows ko handle kar sakta hai, bina model ka explicit choice kiye.

Project ka core vision yeh hai:
- user ko model/provider ka pata nahi lagna chahiye
- system khud decide karega ki kis task ke liye konsa agent aur model best hai
- simple tasks fast models se chale, complex tasks strong reasoning stack se
- multi-step workflows aur specialist agents ek hi product me integrate ho

---

## Current Verified Status

Following checks were run and verified:

- Frontend production build passes successfully
- AI service Python source compiles successfully
- Django backend is not yet runnable in this environment because required dependency is missing (`django-environ`)

### Verified working foundation
- Frontend app builds successfully
- AI service code structure is present and compiles
- multi-provider architecture exists in the AI layer
- orchestrator + router + agent registry exists
- project structure is organized into frontend, backend, and AI service modules

### Not yet verified as working end-to-end
- Django backend boot sequence
- full auth flow
- all API connections between frontend and backend
- real model execution against provider APIs
- end-to-end chat → backend → AI service → reply flow
- production workflow execution
- media generation flow

---

## What is already implemented

### 1. Frontend UI foundation
The frontend app is scaffolded and builds successfully.

Implemented areas include:
- marketing landing pages
- app shell and sidebar structure
- workspace/chat frames
- documents page
- research page
- coding page
- agents and workflows page concepts
- model selector UI

Files include:
- frontend/src/app/router/AppRouter.tsx
- frontend/src/pages/
- frontend/src/components/
- frontend/src/constants/

### 2. AI orchestration architecture
The AI service has the actual orchestration backbone.

Implemented areas include:
- multi-provider registry
- provider router and fallback logic
- model selection based on task complexity
- orchestrator pipeline
- specialist agent registry
- research/coding/document/planning/critic flows structure
- provider category support for LLM, image, audio, video, search, embeddings

Key files:
- ai-service/app/main.py
- ai-service/app/router/model_router.py
- ai-service/app/router/provider_router.py
- ai-service/app/orchestrator/orchestrator.py
- ai-service/app/agents/manager.py
- ai-service/app/providers/registry.py

### 3. Backend platform scaffold
The Django backend has the application-layer structure ready.

Implemented areas include:
- auth/users app structure
- organizations, projects, conversations, documents
- agents/workflows metadata layer
- billing/credits/subscription scaffolding
- general app organization for the product ecosystem

Key files:
- backend/config/
- backend/apps/
- backend/common/

---

## What is still pending

The following work is still required before the product is genuinely complete.

### A. Full environment/app startup
- install missing backend dependencies
- configure environment variables
- run Django migrations and app startup successfully
- verify backend boots without errors

### B. Real API integration
- connect frontend to Django API
- connect Django to AI service
- verify message flow end-to-end
- test chat threads and document routing

### C. Real task routing
- research route to research agent
- coding route to coding agent
- doc Q&A route to document agent
- creative tasks to image/audio/video providers
- complex tasks to planner + validator + critic flow

### D. Production-quality orchestration
- task analysis and complexity classification
- reliable multi-step plan execution
- validation and retry logic
- output synthesis and critique loop
- provider health checks and fallback behavior

### E. Media and documents
- real document ingestion and retrieval
- semantic Q&A over uploaded files
- media generation requests and output review
- citations and source tracking

### F. Reliability and productization
- usage/cost tracking
- error handling
- rate limiting
- retries/timeouts
- logging and observability
- security hardening
- UI polish and final product flows

---

## Recommended project order

### Phase 1 — Make the stack actually run
1. install backend dependencies
2. configure environment values
3. run Django migrations and app startup
4. confirm backend boot passes
5. confirm frontend still builds
6. confirm AI service runs via FastAPI

### Phase 2 — Connect frontend to backend
1. auth flow
2. chat thread creation
3. sending prompt to backend
4. backend calling AI service
5. response back to frontend

### Phase 3 — Complete orchestration flow
1. classify user task
2. choose correct specialist agent
3. choose model/provider automatically
4. run planner/executor/validator pipeline
5. return final answer

### Phase 4 — Add real domain features
1. research flow
2. document Q&A
3. coding agent execution
4. image/audio/video generation
5. workflow chaining

### Phase 5 — Production polish
1. provider health/fallback
2. logs + cost tracking
3. observability
4. safety and retries
5. user experience finishing

---

## Real conclusion

This project already has the right architecture and the core AI orchestration idea in place.

What is working now:
- frontend build succeeds
- AI service source compiles
- project structure and orchestration foundation exist

What is not yet working end-to-end:
- backend startup
- API integration
- full agent execution flow
- real model/provider runtime behavior

So the project is best described as:
- strong architecture foundation
- partially implemented MVP scaffold
- not complete end-to-end production system yet

---

## Next immediate milestone

The next goal should be only this:

Make the stack runnable end-to-end with one simple chat flow:

frontend -> Django backend -> AI service -> model router -> orchestrator -> response

Once that works, add all other features on top of it.

This is the correct next milestone because the rest of the product depends on a reliable execution chain.
