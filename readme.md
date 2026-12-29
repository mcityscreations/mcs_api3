![Node.js](https://img.shields.io/badge/Node.js-v20.x-339933?logo=nodedotjs&logoColor=white)
![Nest.js](https://img.shields.io/badge/-NestJs-ea2845?style=flat-square&logo=nestjs&logoColor=white)
![Typescript](https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white)
![MongoDB](https://img.shields.io/badge/-MongoDB-4DB33D?style=flat&logo=mongodb&logoColor=FFFFFF)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?logo=postgresql&logoColor=white)

# 🚀 Mcitys API 3.0 | A scalable and modular REST API built with modern technologies
Now available at [api3.mcitys.com](https://api3.mcitys.com) !

## The Mcitys project
This repository contains the back-end infrastructure of the [mcitys.com](https://mcitys.com/) website.
Mcitys is the structure that centralizes all the creations of Yves-Leonardo Marchon.
The front-end is a digital portfolio built with Angular. [See the repo](https://github.com/mcityscreations/mcs_angular/tree/main).
The back-end was first created with Express. It was a monolith.I'm actually migrating this application to Angular, the API being the only data provider and handler.

**Features**
- Artwork catalog management
- Exhibitions list management
- Blog articles (publish/update with Quill)
- Media upload and processing (artwork images)
- Dynamic certificates of authenticity
- Exhibition labels with all the details associated to each artwork
- Contact form
- E-invoicing

**Infrastructure**
- DNS routing Planethoster -> OVH
- VPS Debian
- Docker + Docker Compose
- API3 (container)
- Postgresql (container)
- Redis - Caching (container)
- RabbitMQ - Messaging (container)
- Traefik - Load balancing, TLS certificates automated renewal (container)
- Portainer - Graphic interface to manage containers easily

```mermaid
graph TD

    subgraph "Network Layer"
        NT[Internet]
        DNS[DNS Planethoster]
        NT --> DNS
    end
    subgraph "VPS Debian (OVH)"
        PGV[(Postgres volume)]
        RDV[(Redis volume)]
        RBV[(RabbitMQ volume)]
        subgraph "Docker/Docker Compose"
            TR[Traefik - Load balancer]
            AP[API3 - NestJS]
            PG[PostgreSQL]
            RD[Redis]
            RB[RabbitMQ]
            PT[Portainer]
            TR --> AP
            TR --> PT
            AP --> PG
            AP --> RD
            AP --> RB
        end
        PG --> PGV
        RD --> RDV
        RB --> RBV
    end
    subgraph "Linux Cloud (Planesthoster)"
        PH[PhusionPassenger]
        NJ[API 1 & 2 Nodejs]
        MDB[MariaDB - Baremetal]
        PH --> NJ
        NJ --> MDB
    end

    DNS --> TR
    DNS --> PH
```

**Current Projects** 
- Migrate from MariaDB to PostgreSQL (In progress)
- Migrate Node.js/Express raw Javascript code to Nest.js/Typescript (in progress)
- Connect the Mcitys API to the digital store mcitys.fr which is powered by Prestashop. (in progress)
- Digital Invoices handling. Creating a bridge between Prestashop and Qonto API to transmit invoices in the FACTUR-X format to the Tax Authorities.

## 🏗️ Architecture philosophy

This new version of Mcitys API is built using the **Nest.js framework**. As systems grow, maintaining a clean architecture is crucial to avoid the pitfalls of **boilerplate code** and the monolithic structure that is often hard to maintain.

The transition to Nest.js was driven by a commitment to **robust, low-coupled architecture**. My first version (v1) of the API suffered from heavy interconnection, where changing one dependency initiated a cascade of updates throughout the codebase (a common beginner's mistake).

### 🎯 Key Architectural Drivers

The current architecture is built upon the following principles, largely enabled by Nest.js:

* **Inversion of Control (IoC) & Dependency Injection (DI):** Ensures a low-coupled design, making components easily interchangeable and testable.
* **TypeScript & Interfaces:** Guarantees strong typing and maintainability across the entire codebase.
* **Separation of Concerns (SoC):** The application is strictly divided into functional modules (Controllers, Services, Repositories). These modules are dispatched within three layers. The 'common' module stores cross-cutting types, validators and interceptors. The folder 'modules' contains all the business logic of the application. Finally, the module 'system' contains all the services that power the application (databases, metrics, security etc.)

* **Stateless Authentication:** Implementation of JWT-based security with decoupled RoleGuards, designed for seamless transition to microservices.

* **Enterprise Standards:** The framework facilitates the implementation of a microservice ready architecture and enforces high code quality through tools like Prettier, ESLint and SonarQube.

**Goal:** Build a backend architecture that remains maintainable as the project grows in complexity and traffic.

```mermaid
graph TD
    subgraph "App Layer"
        AM[AppModule]
    end

    subgraph "System Layer (Infrastructure)"
        SM[SystemModule]
        SM --> DB[(PostgreSQL / MongoDB)]
        SM --> EVT[EventBus]
        SM --> EXFIL[Exception Filters & Interceptors]
        SM --> ALS[Async Local Storage]
        SM --> LOG[Winston Logging]
        SM --> MON[Monitoring: Prometheus]
    end

    subgraph "Common Layer (Cross-cutting)"
        CM[CommonModule]
        CM --> VD[Validators & Decorators]
        CM --> INT[Interceptors & Pipes]
        CM --> TYP[Shared Interfaces & Types]
    end

    subgraph "Business Layer (Domain)"
        BM[Modules Folder]

        subgraph "Accounting"
        end
        
        subgraph "Content"
            CTM[Contact]
            AWM[Artworks]
            TSM[Translations]
            SEOM[SEO]
            WEM[Weather]
        end

        subgraph "Stores"
            PRS[Prestashop]
        end

        subgraph "Identity"
            SEC[Security & JWT]
            USR[Users]
            ROL[Roles]
        end
    end

    %% Relations
    AM --> SM
    AM --> CM
    AM --> BM
    BM -.-> |Imports| SM
    BM -.-> |Uses| CM
```
This tiered approach ensures that the Business Layer remains lean and focused on domain logic, while infrastructure concerns are abstracted within the System Layer. This structure keeps the application modular and prepares the codebase for future service decomposition if needed.

## 🛡️ Resilience & Observability

To ensure high availability and maintainability, the API implements a multi-layered resilience strategy:

* **Advanced Error Management:** Using NestJS Global Filters, the system ensures that no unhandled exception can crash the process. Errors are intercepted, sanitized, and returned with standardized HTTP responses.

* **Distributed Tracing (Correlation IDs):** Every request is assigned a unique UUID (Correlation ID). This ID is propagated through all services and logs, allowing for seamless debugging across complex flows.

* **Hybrid Logging Strategy:** Real-time structured logs via Winston for immediate console feedback.

* **Persistence:** Critical logs and audit trails are indexed in MongoDB, enabling high-speed searches and historical analysis.

* **Health Monitoring:** Implementation of the Prometheus metrics exporter to track system vitals (CPU, Memory, Request Latency), ready for Grafana visualization.

## 🛠️ Key technologies

| Role | Technology |
| :--- | :--- |
| **Framework** | Nest.js |
| **Language** | TypeScript |
| **Databases** | MariaDB -> PostgreSQL & MongoDB |
| **Containerizing** | Docker & Docker Compose |
| **Cache & Sessions** | Redis |
| **Frontend** | Angular |

## Database architecture
[Learn more](https://github.com/mcityscreations/mcs_api3/blob/main/src/database/postgresql/readme.md)

## Media uploads

The authenticated `POST /media/uploads` endpoint is restricted to `ADMIN` and
`ARTIST` roles. Configure `MEDIA_S3_ENDPOINT`, `MEDIA_S3_REGION`,
`MEDIA_S3_BUCKET`, `MEDIA_S3_ACCESS_KEY_ID` and `MEDIA_S3_SECRET_ACCESS_KEY`
for the OVH S3-compatible bucket. Use a private bucket, restrict the storage
credentials to the required upload and snapshot prefixes, and configure bucket
CORS to allow `PUT` and `Content-Type` from the web application's origin.

Nest providers can inject `S3_CLIENT` from `MediaModule` as `S3Client` and
call `initialize()` to obtain the shared AWS client and bucket. Configuration
is validated when the client is first used.

The response contains a five-minute presigned PUT URL for
`uploads/<uploadId>` and the required `Content-Type` header. The URL can be
reused until it expires. After uploading, call
`POST /media/uploads/<uploadId>/complete` with the same authenticated user.
JPEG, PNG and MP4 files are accepted. Completion checks the stored upload
record, size and file signature, copies the object to a server-controlled
snapshot and returns `202` with status `queued`.

Uploads are limited to 1.5 MB (1,500,000 bytes), including MP4 files. The
presigned PUT binds the declared `Content-Length`; HTTP clients must send that
length (browsers set it automatically for a file or Blob). Completion checks
the actual object size again, including after copying it to a snapshot.

Apply `init-db/05-media-upload.sql` to existing databases and grant the
standard database user usage on the `media` schema and select, insert and
update access to `media.upload`. New installations receive these permissions
through `init-db/01-init.sh`. Storage credentials need read and copy/write
access to the upload and snapshot prefixes; clients must not be able to write
to the snapshot prefix.

The image and video workers are not implemented yet: queued jobs will not
process files. Clients should retry completion after a failure; the same job ID
is used for retries. Completed and failed queue jobs are retained for
deduplication; configure an operational retention strategy together with
idempotent workers. Set a bucket lifecycle policy for abandoned temporary
objects and unused snapshots, without deleting snapshots still needed by jobs.
File-signature checks are not a substitute for validating decoded content.
The `validateImageDimensions` helper checks JPEG and PNG dimensions and decodes
the image; it returns stored dimensions or throws on invalid input. It is not
wired into the unfinished worker yet.
The `createImageXmp` helper builds metadata for title, creator and copyright;
resizing and embedding that XMP are not implemented yet.
Do not publish uploaded objects until processing and the remaining safeguards
are implemented.
