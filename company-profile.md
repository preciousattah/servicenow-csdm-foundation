# Tamberline Retail Group — company profile

Tamberline is a fictional company. Every person, product and address below is invented for this portfolio, so you can publish screenshots freely.

## At a glance

| | |
|---|---|
| Business | Home and outdoor goods retailer, selling in stores and online |
| Size | About 500 employees |
| Sites | 1 head office, 1 data centre, 1 distribution centre, 12 stores (all UK) |
| IT team | About 35 people, led by the CIO |
| Why they need you | The CMDB is a spreadsheet nobody trusts. Outages take too long to diagnose because nobody can say which servers a service depends on or who owns it. |

Your role in the story is the newly hired CMDB and data management specialist. Project 1 gives Tamberline a service model. Later projects load, clean and govern the asset data underneath it.

## Sites

| Location name (use exactly) | City | What is there |
|---|---|---|
| Tamberline HQ - Manchester | Manchester | Head office, most office staff |
| Tamberline Data Centre - Leeds | Leeds | All servers and core network |
| Tamberline Distribution Centre - Birmingham | Birmingham | Warehouse, label printers, handheld scanners |
| Tamberline Store - *City* | 12 cities | Tills, a few PCs, store network |

The 12 store cities are Manchester, Leeds, Birmingham, Liverpool, Sheffield, Bristol, Newcastle, Nottingham, Glasgow, Edinburgh, Cardiff and London.

## Departments

Retail Operations, E-commerce, Supply Chain, Finance, Human Resources, Information Technology, Marketing, Customer Service.

## Key people

| Name | User ID | Title | Role in the CMDB |
|---|---|---|---|
| Amara Whitlock | amara.whitlock | Chief Information Officer | Owns capabilities and application services |
| Tobias Renner | tobias.renner | Head of Infrastructure | Owns Server Hosting |
| Priya Nandakumar | priya.nandakumar | Head of E-commerce | Business owner of the storefront |
| Marcus Oyelaran | marcus.oyelaran | Retail Operations Director | Business owner of point of sale |
| Helen Castellane | helen.castellane | Finance Director | Business owner of finance and analytics |
| Joao Figueira | joao.figueira | Supply Chain Director | Business owner of stock and warehouse |
| Sian Broadbent | sian.broadbent | HR Director | Business owner of HR |
| Naomi Fairweather | naomi.fairweather | Marketing Director | Business owner of CRM |
| Kwame Addison | kwame.addison | Retail Applications Manager | IT owner of retail applications |
| Lucia Hartmann | lucia.hartmann | E-commerce Engineering Lead | IT owner of storefront and CRM |
| Isla McAllister | isla.mcallister | Corporate Applications Manager | IT owner of corporate applications |
| Ravi Deshmukh | ravi.deshmukh | Database Team Lead | Owns Database Hosting |
| Elif Kaplan | elif.kaplan | Network Team Lead | Owns Network Services |
| Chen Liwei | chen.liwei | Cloud Platform Lead | Platform engineer |
| Owen Marsh | owen.marsh | Service Desk Manager | Runs the service desk |
| Grace Thornbury | grace.thornbury | Configuration Manager | Your manager; owns CMDB data quality |

All email addresses follow `first.last@tamberline.example`.

## Support groups

Every group name starts with `TMB` so it never collides with the demo groups already in a developer instance.

| Group | Manager | Looks after |
|---|---|---|
| TMB Service Desk | Owen Marsh | First-line support |
| TMB Server Operations | Tobias Renner | Windows and Linux servers |
| TMB Network Operations | Elif Kaplan | Store, warehouse and data-centre networks |
| TMB Database Administration | Ravi Deshmukh | PostgreSQL and SQL Server |
| TMB Cloud Platform | Chen Liwei | Virtualisation platform |
| TMB Retail Application Support | Kwame Addison | POS, stock and warehouse applications |
| TMB Corporate Application Support | Isla McAllister | Finance, HR, CRM, analytics |
| TMB E-commerce Engineering | Lucia Hartmann | The web store |
| TMB CMDB Data Governance | Grace Thornbury | CMDB quality and certification |
| TMB Change Advisory Board | Amara Whitlock | Approves production changes |

## What the business does, and with what

Each row reads left to right: the business needs a capability, an application provides it, and that application is deployed as one or more application services.

| Business capability | Business application | Type | Application services (deployments) |
|---|---|---|---|
| Sell Online | Tamberline.com Storefront | Built in-house | Storefront - PROD, Storefront - STAGING, Storefront - DEV |
| Sell In-Store | StorePoint POS | Bought (COTS) | StorePoint POS - PROD, StorePoint POS - TEST |
| Manage Inventory | StockWise Inventory | Bought (COTS) | StockWise - PROD, StockWise - TEST |
| Fulfil Orders | RouteRunner WMS | Bought (COTS) | RouteRunner WMS - PROD, RouteRunner WMS - TEST |
| Manage Finances | LedgerOne Finance | Cloud (SaaS) | LedgerOne - PROD |
| Manage Workforce | PeopleHub HR | Cloud (SaaS) | PeopleHub - PROD |
| Engage Customers | LoyaltyLoop CRM | Cloud (SaaS) | LoyaltyLoop - PROD |
| Analyse Performance | InsightBoard Analytics | Bought (COTS) | InsightBoard - PROD |

## Services the business consumes

| Business service | Service offering | Depends on these application services | Criticality |
|---|---|---|---|
| Online Shopping | Online Shopping - UK Web Store | Storefront - PROD, LoyaltyLoop - PROD | 1 - most critical |
| In-Store Retail | In-Store Checkout - All Stores | StorePoint POS - PROD, StockWise - PROD | 1 - most critical |
| Order Fulfilment | Warehouse Fulfilment - Birmingham DC | RouteRunner WMS - PROD, StockWise - PROD | 2 - somewhat critical |
| Finance and Accounting | Financial Reporting - Corporate | LedgerOne - PROD, InsightBoard - PROD | 2 - somewhat critical |
| Employee Services | HR Self-Service - All Staff | PeopleHub - PROD | 3 - less critical |

## Services IT provides

| Technical service | Service offering | Support group |
|---|---|---|
| Server Hosting | Linux Server Hosting - Production | TMB Server Operations |
| Server Hosting | Windows Server Hosting - Production | TMB Server Operations |
| Database Hosting | PostgreSQL Hosting - Production | TMB Database Administration |
| Database Hosting | SQL Server Hosting - Production | TMB Database Administration |
| Network Services | Store Network - UK | TMB Network Operations |
| Application Support | Retail Application Support | TMB Retail Application Support |
| Application Support | Corporate Application Support | TMB Corporate Application Support |

## Infrastructure in Project 1

Only the four servers behind the web store are modelled now, and they are left thin on purpose (no serial number or IP address).

| Server | Role | Class |
|---|---|---|
| tmb-web-p01 | Storefront web server 1 | Linux Server |
| tmb-web-p02 | Storefront web server 2 | Linux Server |
| tmb-app-p01 | Storefront application server | Linux Server |
| tmb-db-p01 | Storefront PostgreSQL database server | Linux Server |

The other 926 devices arrive in Project 2 from the messy asset register in [data/messy_assets.csv](data/messy_assets.csv). Those four servers are in that file too, which lets you show the identification engine matching existing records.
