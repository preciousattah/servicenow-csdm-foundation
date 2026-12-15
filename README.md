# CSDM-aligned CMDB foundation in ServiceNow

A service model for a fictional 500-person UK retailer, built in a ServiceNow Personal Developer Instance and aligned to the Common Service Data Model (CSDM). Every record has an owner and a support group, and a verification script scores the model for completeness.

This is the first project in a series on CMDB data management.

## The problem

Tamberline Retail Group (fictional) runs a web store, twelve shops and a distribution centre. It has servers and applications but no service model. Nobody can answer three basic questions:

- Which servers does the web store depend on?
- Who owns each application, and which team supports it?
- If a server fails, which business service is affected?

Without those answers, incidents are routed by guesswork and changes are approved without knowing their impact.

The full company profile is in [company-profile.md](company-profile.md).

## What I built

| Layer | Table | Records |
|---|---|---|
| Business capabilities | `cmdb_ci_business_capability` | 8 |
| Business applications | `cmdb_ci_business_app` | 8 |
| Application services | `cmdb_ci_service_auto` | 13 |
| Business services | `cmdb_ci_service_business` | 5 |
| Technical services | `cmdb_ci_service_technical` | 4 |
| Service offerings | `service_offering` | 12 |
| Linux servers | `cmdb_ci_linux_server` | 4 |
| Relationships | `cmdb_rel_ci` | 41 |

Underneath sits the foundation data: 1 company, 15 locations, 8 departments, 16 users and 10 support groups.

One slice of the model, the web store, was built by hand on the forms to learn each table. The rest was loaded with a script so the whole model can be rebuilt on any instance.

## How the model fits together

```mermaid
flowchart TD
    CAP[Business capability<br>Sell Online] -->|Provided by| APP[Business application<br>Tamberline.com Storefront]
    APP -->|Uses| SVC[Application service<br>Storefront - PROD]
    BS[Business service<br>Online Shopping] -.->|parent of| OFF[Service offering<br>Online Shopping - UK Web Store]
    OFF -->|Depends on| SVC
    SVC -->|Depends on| SRV[Linux servers<br>tmb-web-p01, tmb-web-p02,<br>tmb-app-p01, tmb-db-p01]
```

## Relationship choices

| From (parent) | Relationship type | To (child) | Count |
|---|---|---|---|
| Business capability | Provided by::Provides | Business application | 8 |
| Business application | Uses::Used by | Application service | 13 |
| Service offering | Depends on::Used by | Application service | 9 |
| Application service | Depends on::Used by | Linux server | 4 |
| Technical service offering | Contains::Contained by | Application service | 7 |

Two decisions worth explaining:

- **Business application to application service.** CSDM 4 used *Consumes::Consumed by*. The CSDM 5 documentation uses *Uses::Used by*. The seed script tries *Uses* first and falls back to *Consumes*, so it works on either.
- **Offering to service.** A service offering is tied to its service by the **Parent** field, not by a relationship record.

## Proving the data is complete

[scripts/03_verify.js](scripts/03_verify.js) is a read-only scorecard. It checks:

- record counts for each layer against the design
- that ownership fields are filled (owner, support group, managed-by group, change group)
- structural gaps: a capability with no application, an application with no application service, a production service with no offering, a server nothing depends on
- that every application service is marked Operational

**A real fault it caught.** After the first load, the scorecard reported 12 application services as Non-Operational. The cause was a platform default: ServiceNow sets a new application service to Non-Operational and to "4 - not critical" the moment it is created. The seed script only filled empty fields, so it never corrected them. I changed the script to set those two fields explicitly, re-ran it, and the scorecard came back clean.

**A deliberate test.** I deleted one business application record to see what the scorecard would do. It reported three things: only 7 of 8 business applications, a capability that no application provides, and an application service not linked to any business application. Re-running the seed script put the record and its two relationships back.

## Screenshots

**Dependency map: offering, application services and servers**

![Dependency map](screenshots/01-dependency-map.png)

**Business applications grouped by support group**

![Applications grouped by support group](screenshots/02-apps-by-support-group.png)

**Business application form with ownership fields added to the layout**

![Business application form](screenshots/03-business-application-form.png)

**Scorecard: model complete**

![Clean scorecard](screenshots/04-scorecard-clean.png)

**Scorecard: gaps reported**

![Scorecard with gaps](screenshots/05-scorecard-gap.png)

## Scripts

Run them in **System Definition > Scripts - Background**, global scope, in this order.

| Script | What it does |
|---|---|
| [01_seed_foundation.js](scripts/01_seed_foundation.js) | Company, locations, departments, users, groups and memberships |
| [02_seed_csdm.js](scripts/02_seed_csdm.js) | The CSDM service model and its 41 relationships |
| [03_verify.js](scripts/03_verify.js) | Read-only scorecard |
| [99_cleanup.js](scripts/99_cleanup.js) | Removes the project data. Runs as a dry run unless you change a flag |

The seed scripts are safe to re-run. Each record is looked up before it is created, and on an existing record only empty fields are filled.

They write directly to the tables. That is acceptable for a small, hand-curated service model. Bulk infrastructure data should go through the Identification and Reconciliation Engine instead, which is the next project.

## What I learned

- A business application is the product. An application service is one running copy of it. Keeping them separate is what makes impact analysis work.
- Platform defaults can leave data wrong without any field being empty, so a completeness check has to test values as well as blanks.
- CMDB records are data, not configuration. An update set does not capture them, so repeatable scripts are the backup.
- Changing a form layout is configuration, and an update set does capture that.

## Next

Loading 1,000 rows of messy asset data through the Identification and Reconciliation Engine without creating duplicates. The four servers in this model were left without serial numbers on purpose, so the import has to match them by name.
