/*
 * Tamberline Retail Group - Project 1 - Script 2 of 3: CSDM SERVICE MODEL
 * Creates: 8 business capabilities, 8 business applications, 13 application services,
 *          5 business services + 5 offerings, 4 technical services + 7 offerings,
 *          4 Linux servers, and the CSDM relationships between them.
 *
 * Run script 01 first (this script looks up the users and groups it created).
 * Where to run: All > System Definition > Scripts - Background  (scope: global)
 *
 * Safe to re-run. For each record it:
 *   - looks it up by name in its class (a simple stand-in for an identification rule),
 *   - creates it if missing,
 *   - if it already exists (for example you made it by hand), only fills fields that are still EMPTY.
 * It never overwrites a value you typed and never deletes anything.
 *
 * One exception: on application services, Operational status and Business criticality are always set.
 * The platform fills both with a default (Non-Operational, 4 - not critical) the moment the record is
 * created, so they are never empty and "fill only empty fields" cannot correct them.
 */
(function () {
    // ------------------------------------------------------------ settings
    var COMPANY = 'Tamberline Retail Group';

    // Business Application -> Application Service.
    // CSDM 5 documentation prescribes Uses::Used by; CSDM 4 and earlier used Consumes::Consumed by
    // (and Enterprise Architecture Workspace still expects Consumes). The first name found on your instance is used.
    var REL_APP_TO_SERVICE = ['Uses::Used by', 'Consumes::Consumed by'];
    var REL_DEPENDS = ['Depends on::Used by'];
    var REL_CONTAINS = ['Contains::Contained by'];
    // -----------------------------------------------------------------------

    var stats = {};
    var warned = {};
    var relCount = { created: 0, existing: 0, skipped: 0 };

    function log(msg) { gs.info('[TMB] ' + msg); }
    function note(key, msg) { if (!warned[key]) { warned[key] = true; gs.warn('[TMB] NOTE: ' + msg); } }
    function count(table, what) {
        if (!stats[table]) stats[table] = { created: 0, existing: 0, completed: 0, failed: 0 };
        stats[table][what]++;
    }

    function lookup(table, field, value) {
        var gr = new GlideRecord(table);
        if (!gr.isValid()) return '';
        gr.addQuery(field, value);
        gr.setLimit(1);
        gr.query();
        return gr.next() ? gr.getUniqueValue() + '' : '';
    }
    function userId(userName) {
        var id = lookup('sys_user', 'user_name', userName);
        if (!id) note('user.' + userName, 'User ' + userName + ' not found - run script 01 first. Owner left empty.');
        return id;
    }
    function groupId(name) {
        var id = lookup('sys_user_group', 'name', name);
        if (!id) note('group.' + name, 'Group "' + name + '" not found - run script 01 first. Group left empty.');
        return id;
    }

    // Set a choice or reference field from the text a person sees on the form.
    // labels is a list of acceptable texts; the first one that exists on this instance wins.
    function setByLabel(gr, field, labels) {
        var table = gr.getTableName() + '';
        if (!gr.isValidField(field)) { note(table + '.' + field, 'Field ' + table + '.' + field + ' does not exist - left empty.'); return false; }
        try {
            var type = gr.getElement(field).getED().getInternalType() + '';
            var i, j;
            if (type == 'reference') {
                for (i = 0; i < labels.length; i++) {
                    gr.setDisplayValue(field, labels[i]);
                    if (gr.getValue(field)) return true;
                }
            } else {
                var list = GlideChoiceList.getChoiceList(table, field);
                for (i = 0; i < labels.length; i++) {
                    var want = labels[i].toLowerCase();
                    for (j = 0; j < list.getSize(); j++) {
                        var c = list.getChoice(j);
                        var hit = false;
                        if ((c.getLabel() + '').toLowerCase() == want) hit = true;
                        if ((c.getValue() + '').toLowerCase() == want) hit = true;
                        if (hit) {
                            gr.setValue(field, c.getValue() + '');
                            return true;
                        }
                    }
                }
            }
            note(table + '.' + field + '.' + labels[0], table + '.' + field + ' has no option called "' + labels.join('" or "') + '" - left at its default.');
        } catch (e) {
            note(table + '.' + field + '.err', 'Could not set ' + table + '.' + field + ' (' + e + ') - left at its default.');
        }
        return false;
    }

    // True when there is no value to set.
    function blank(v) {
        if (v == null) return true;
        return ('' + v) == '';
    }

    function isEmpty(gr, field) {
        if (!gr.isValidField(field)) return false;
        return gr.getElement(field).nil();
    }

    // May this field be written? Always on a new record; on an existing record only while it is empty.
    function writable(gr, field, onlyIfEmpty) {
        if (!onlyIfEmpty) return true;
        return isEmpty(gr, field);
    }

    // values = plain field values (text or sys_ids). labels = { field: [acceptable option texts] }.
    function applyFields(gr, values, labels, onlyIfEmpty) {
        var table = gr.getTableName() + '';
        var changed = false, f;
        for (f in values) {
            if (blank(values[f])) {
                // nothing to set
            } else if (!gr.isValidField(f)) {
                note(table + '.' + f, 'Field ' + table + '.' + f + ' does not exist - left empty.');
            } else if (writable(gr, f, onlyIfEmpty)) {
                gr.setValue(f, values[f]);
                changed = true;
            }
        }
        for (f in labels) {
            if (writable(gr, f, onlyIfEmpty)) {
                if (setByLabel(gr, f, labels[f])) changed = true;
            }
        }
        return changed;
    }

    // forced = { field: [acceptable option texts] } for fields that are set even when they already hold a value.
    // Returns true when a value actually changed.
    function applyForced(gr, forced) {
        var changed = false, f;
        for (f in forced) {
            if (gr.isValidField(f)) {
                var before = gr.getValue(f) + '';
                if (setByLabel(gr, f, forced[f])) {
                    if ((gr.getValue(f) + '') != before) changed = true;
                }
            }
        }
        return changed;
    }

    function ensure(table, name, values, labels, forced) {
        var gr = new GlideRecord(table);
        if (!gr.isValid()) { note(table, 'Table ' + table + ' does not exist on this instance - records skipped (see Step 3 of the guide).'); return ''; }
        gr.addQuery('name', name);
        gr.setLimit(1);
        gr.query();
        if (gr.next()) {
            var touched = false;
            if (applyFields(gr, values, labels, true)) touched = true;
            if (forced) {
                if (applyForced(gr, forced)) touched = true;
            }
            var filled = false;
            if (touched) {
                if (gr.update()) filled = true;
            }
            if (filled) count(table, 'completed');
            else count(table, 'existing');
            return gr.getUniqueValue() + '';
        }
        gr = new GlideRecord(table);
        gr.initialize();
        gr.setValue('name', name);
        applyFields(gr, values, labels, false);
        if (forced) applyForced(gr, forced);
        var id = gr.insert();
        if (!id) {
            count(table, 'failed');
            gs.warn('[TMB] FAILED to create ' + table + ' "' + name + '": ' + gr.getLastErrorMessage());
            return '';
        }
        count(table, 'created');
        return id + '';
    }

    var relTypeCache = {};
    function relType(names) {
        var key = names.join('|');
        if (typeof relTypeCache[key] == 'undefined') {
            relTypeCache[key] = '';
            for (var i = 0; i < names.length; i++) {
                if (!relTypeCache[key]) {
                    relTypeCache[key] = lookup('cmdb_rel_type', 'name', names[i]);
                    if (relTypeCache[key]) log('Relationship type in use: ' + names[i]);
                }
            }
            if (!relTypeCache[key]) note('rel.' + key, 'Relationship type "' + names.join('" / "') + '" not found in cmdb_rel_type - those relationships were skipped.');
        }
        return relTypeCache[key];
    }
    function relate(parentId, typeNames, childId) {
        var typeId = relType(typeNames);
        var ready = true;
        if (!parentId) ready = false;
        if (!childId) ready = false;
        if (!typeId) ready = false;
        if (!ready) { relCount.skipped++; return; }
        var r = new GlideRecord('cmdb_rel_ci');
        r.addQuery('parent', parentId);
        r.addQuery('child', childId);
        r.addQuery('type', typeId);
        r.setLimit(1);
        r.query();
        if (r.hasNext()) { relCount.existing++; return; }
        r = new GlideRecord('cmdb_rel_ci');
        r.initialize();
        r.setValue('parent', parentId);
        r.setValue('child', childId);
        r.setValue('type', typeId);
        if (r.insert()) relCount.created++; else relCount.skipped++;
    }

    // --------------------------------------------------------- shared lookups
    var companyId = lookup('core_company', 'name', COMPANY);
    if (!companyId) { gs.error('[TMB] Company "' + COMPANY + '" not found. Run script 01 first. Nothing was created.'); return; }
    var dcLocation = lookup('cmn_location', 'name', 'Tamberline Data Centre - Leeds');
    var CAB = groupId('TMB Change Advisory Board');
    var LIVE = { life_cycle_stage: ['Operational'], life_cycle_stage_status: ['In Use'] };
    var CRIT = { 1: ['1 - most critical'], 2: ['2 - somewhat critical'], 3: ['3 - less critical'], 4: ['4 - not critical'] };

    function merge(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }

    // ---------------------------------------------- 1. business capabilities
    var capabilities = {
        'Sell In-Store': 'Take payment for goods in Tamberline stores.',
        'Sell Online': 'Sell goods to customers through the web store.',
        'Manage Inventory': 'Know what stock exists and where it is.',
        'Fulfil Orders': 'Pick, pack and ship customer and store orders.',
        'Manage Finances': 'Record, report and control company finances.',
        'Manage Workforce': 'Hire, pay and manage employees.',
        'Engage Customers': 'Run loyalty schemes and customer communication.',
        'Analyse Performance': 'Report on sales, stock and operations.'
    };
    var cap = {}, name;
    for (name in capabilities) {
        cap[name] = ensure('cmdb_ci_business_capability', name,
            { short_description: capabilities[name], company: companyId, owned_by: userId('amara.whitlock') }, {});
    }

    // ------------------------------------------------ 2. business applications
    // [name, description, capability, business owner, IT owner, support group, type, install, architecture]
    var apps = [
        ['Tamberline.com Storefront', 'Customer-facing web store built in-house.', 'Sell Online', 'priya.nandakumar', 'lucia.hartmann', 'TMB E-commerce Engineering', 'Homegrown', 'On Premise', 'Web Based'],
        ['StorePoint POS', 'Point-of-sale system used at every store till.', 'Sell In-Store', 'marcus.oyelaran', 'kwame.addison', 'TMB Retail Application Support', 'COTS', 'On Premise', 'Client Server'],
        ['StockWise Inventory', 'Stock levels, replenishment and stock transfers.', 'Manage Inventory', 'joao.figueira', 'kwame.addison', 'TMB Retail Application Support', 'COTS', 'On Premise', 'Client Server'],
        ['RouteRunner WMS', 'Warehouse management for the Birmingham distribution centre.', 'Fulfil Orders', 'joao.figueira', 'kwame.addison', 'TMB Retail Application Support', 'COTS', 'On Premise', 'Web Based'],
        ['LedgerOne Finance', 'General ledger, payables, receivables and reporting.', 'Manage Finances', 'helen.castellane', 'isla.mcallister', 'TMB Corporate Application Support', 'COTS', 'Cloud', 'Web Based'],
        ['PeopleHub HR', 'HR records, payroll and employee self-service.', 'Manage Workforce', 'sian.broadbent', 'isla.mcallister', 'TMB Corporate Application Support', 'COTS', 'Cloud', 'Web Based'],
        ['LoyaltyLoop CRM', 'Customer loyalty accounts and marketing campaigns.', 'Engage Customers', 'naomi.fairweather', 'lucia.hartmann', 'TMB Corporate Application Support', 'COTS', 'Cloud', 'Web Based'],
        ['InsightBoard Analytics', 'Sales, stock and finance dashboards.', 'Analyse Performance', 'helen.castellane', 'isla.mcallister', 'TMB Corporate Application Support', 'COTS', 'On Premise', 'Web Based']
    ];
    var app = {}, i;
    // Business Capability (parent) --Provided by::Provides--> Business Application (child)
    var capRelNormal = lookup('cmdb_rel_type', 'name', 'Provided by::Provides');
    for (i = 0; i < apps.length; i++) {
        var a = apps[i];
        app[a[0]] = ensure('cmdb_ci_business_app', a[0], {
            short_description: a[1], company: companyId, owned_by: userId(a[3]), it_application_owner: userId(a[4]),
            managed_by_group: groupId(a[5]), support_group: groupId(a[5])
        }, merge(LIVE, { application_type: [a[6]], install_type: [a[7]], architecture_type: [a[8]] }));
        if (capRelNormal) relate(cap[a[2]], ['Provided by::Provides'], app[a[0]]);
        else relate(app[a[0]], ['Provides::Provided by'], cap[a[2]]);
    }

    // ------------------------------------------------- 3. application services
    // [name, business application, environment, criticality, support group]
    var services = [
        ['Storefront - PROD', 'Tamberline.com Storefront', 'Production', 1, 'TMB E-commerce Engineering'],
        ['Storefront - STAGING', 'Tamberline.com Storefront', 'Test', 3, 'TMB E-commerce Engineering'],
        ['Storefront - DEV', 'Tamberline.com Storefront', 'Development', 4, 'TMB E-commerce Engineering'],
        ['StorePoint POS - PROD', 'StorePoint POS', 'Production', 1, 'TMB Retail Application Support'],
        ['StorePoint POS - TEST', 'StorePoint POS', 'Test', 4, 'TMB Retail Application Support'],
        ['StockWise - PROD', 'StockWise Inventory', 'Production', 2, 'TMB Retail Application Support'],
        ['StockWise - TEST', 'StockWise Inventory', 'Test', 4, 'TMB Retail Application Support'],
        ['RouteRunner WMS - PROD', 'RouteRunner WMS', 'Production', 2, 'TMB Retail Application Support'],
        ['RouteRunner WMS - TEST', 'RouteRunner WMS', 'Test', 4, 'TMB Retail Application Support'],
        ['LedgerOne - PROD', 'LedgerOne Finance', 'Production', 2, 'TMB Corporate Application Support'],
        ['PeopleHub - PROD', 'PeopleHub HR', 'Production', 3, 'TMB Corporate Application Support'],
        ['LoyaltyLoop - PROD', 'LoyaltyLoop CRM', 'Production', 3, 'TMB Corporate Application Support'],
        ['InsightBoard - PROD', 'InsightBoard Analytics', 'Production', 3, 'TMB Corporate Application Support']
    ];
    var svc = {};
    for (i = 0; i < services.length; i++) {
        var s = services[i];
        svc[s[0]] = ensure('cmdb_ci_service_auto', s[0], {
            short_description: s[2] + ' deployment of ' + s[1] + '.', company: companyId,
            owned_by: userId('amara.whitlock'), managed_by_group: groupId(s[4]), support_group: groupId(s[4]), change_control: CAB
        }, merge(LIVE, {
            environment: [s[2]], used_for: [s[2]], service_classification: ['Application Service']
        }), {
            // Always set: the platform defaults these to Non-Operational and 4 - not critical.
            operational_status: ['Operational'], busines_criticality: CRIT[s[3]]
        });
        relate(app[s[1]], REL_APP_TO_SERVICE, svc[s[0]]);
    }

    // -------------------------------- 4. business services and their offerings
    // [service, description, owner, criticality, offering, [application services the offering depends on]]
    var business = [
        ['Online Shopping', 'Customers browse and buy from Tamberline online.', 'priya.nandakumar', 1, 'Online Shopping - UK Web Store', ['Storefront - PROD', 'LoyaltyLoop - PROD']],
        ['In-Store Retail', 'Customers buy goods at the till in a store.', 'marcus.oyelaran', 1, 'In-Store Checkout - All Stores', ['StorePoint POS - PROD', 'StockWise - PROD']],
        ['Order Fulfilment', 'Orders are picked, packed and shipped.', 'joao.figueira', 2, 'Warehouse Fulfilment - Birmingham DC', ['RouteRunner WMS - PROD', 'StockWise - PROD']],
        ['Finance and Accounting', 'Finance staff record and report company finances.', 'helen.castellane', 2, 'Financial Reporting - Corporate', ['LedgerOne - PROD', 'InsightBoard - PROD']],
        ['Employee Services', 'Staff manage pay, leave and personal details.', 'sian.broadbent', 3, 'HR Self-Service - All Staff', ['PeopleHub - PROD']]
    ];
    var j;
    for (i = 0; i < business.length; i++) {
        var b = business[i];
        var bsId = ensure('cmdb_ci_service_business', b[0],
            { short_description: b[1], company: companyId, owned_by: userId(b[2]) },
            merge(LIVE, { busines_criticality: CRIT[b[3]], service_classification: ['Business Service'] }));
        var boId = ensure('service_offering', b[4],
            { parent: bsId, short_description: 'Offering of the ' + b[0] + ' business service.', company: companyId, owned_by: userId(b[2]), change_control: CAB },
            merge(LIVE, { busines_criticality: CRIT[b[3]], service_classification: ['Business Service'] }));
        for (j = 0; j < b[5].length; j++) relate(boId, REL_DEPENDS, svc[b[5][j]]);
    }

    // ------------------------------- 5. technical services and their offerings
    // CSDM 5 calls these "technology management services"; the table is still cmdb_ci_service_technical.
    var TECH = ['Technology Management Service', 'Technical Service'];
    // [service, description, owner, [[offering, support group, [application services it supports]]]]
    var technical = [
        ['Server Hosting', 'Provision and operation of physical and virtual servers.', 'tobias.renner', [
            ['Linux Server Hosting - Production', 'TMB Server Operations', []],
            ['Windows Server Hosting - Production', 'TMB Server Operations', []]]],
        ['Database Hosting', 'Provision and operation of database platforms.', 'ravi.deshmukh', [
            ['PostgreSQL Hosting - Production', 'TMB Database Administration', []],
            ['SQL Server Hosting - Production', 'TMB Database Administration', []]]],
        ['Network Services', 'Store, warehouse and data-centre connectivity.', 'elif.kaplan', [
            ['Store Network - UK', 'TMB Network Operations', []]]],
        ['Application Support', 'Operational support of business applications.', 'kwame.addison', [
            ['Retail Application Support', 'TMB Retail Application Support', ['StorePoint POS - PROD', 'StockWise - PROD', 'RouteRunner WMS - PROD']],
            ['Corporate Application Support', 'TMB Corporate Application Support', ['LedgerOne - PROD', 'PeopleHub - PROD', 'LoyaltyLoop - PROD', 'InsightBoard - PROD']]]]
    ];
    for (i = 0; i < technical.length; i++) {
        var t = technical[i];
        var tsId = ensure('cmdb_ci_service_technical', t[0],
            { short_description: t[1], company: companyId, owned_by: userId(t[2]) },
            merge(LIVE, { service_classification: TECH }));
        for (j = 0; j < t[3].length; j++) {
            var o = t[3][j];
            var toId = ensure('service_offering', o[0],
                { parent: tsId, short_description: 'Offering of the ' + t[0] + ' technical service.', company: companyId,
                  owned_by: userId(t[2]), support_group: groupId(o[1]), managed_by_group: groupId(o[1]), change_control: CAB },
                merge(LIVE, { service_classification: TECH }));
            // Technical offering (parent) --Contains::Contained by--> Application Service (child): "this team supports these services".
            for (var k = 0; k < o[2].length; k++) relate(toId, REL_CONTAINS, svc[o[2][k]]);
        }
    }

    // --------------------------------- 6. infrastructure for Storefront - PROD
    // Left deliberately thin (no serial number or IP). Project 2 imports the full asset register and the
    // identification engine should MATCH these four servers by name instead of creating duplicates.
    var servers = [
        ['tmb-web-p01', 'Storefront web server 1'], ['tmb-web-p02', 'Storefront web server 2'],
        ['tmb-app-p01', 'Storefront application server'], ['tmb-db-p01', 'Storefront PostgreSQL database server']
    ];
    for (i = 0; i < servers.length; i++) {
        var srvId = ensure('cmdb_ci_linux_server', servers[i][0], {
            short_description: servers[i][1], company: companyId, location: dcLocation,
            support_group: groupId('TMB Server Operations'), managed_by_group: groupId('TMB Server Operations')
        }, { environment: ['Production'] });
        relate(svc['Storefront - PROD'], REL_DEPENDS, srvId);
    }

    // ---------------------------------------------------------------- summary
    log('================ CSDM SEED COMPLETE ================');
    for (var tb in stats) {
        log(tb + ': created ' + stats[tb].created + ', already complete ' + stats[tb].existing +
            ', existing but updated ' + stats[tb].completed + ', failed ' + stats[tb].failed);
    }
    log('cmdb_rel_ci (relationships): created ' + relCount.created + ', already existed ' + relCount.existing + ', skipped ' + relCount.skipped);
    log('Expected totals (created + existing): capabilities 8, business apps 8, application services 13, business services 5, technical services 4, offerings 12, Linux servers 4, relationships 41.');
})();
