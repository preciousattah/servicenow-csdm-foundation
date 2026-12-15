/*
 * Tamberline Retail Group - Project 1 - Script 1 of 3: FOUNDATION DATA
 * Creates: 1 company, 15 locations, 8 departments, 16 users, 10 groups, group memberships.
 *
 * Where to run: All > System Definition > Scripts - Background  (scope: global)
 * Safe to re-run: every record is looked up first and only created if it is missing.
 * On a record that already exists it fills only fields that are still empty.
 * It never overwrites a value you typed and never deletes anything.
 */
(function () {
    var COMPANY = 'Tamberline Retail Group';
    var EMAIL_DOMAIN = '@tamberline.example';
    var stats = {};
    var warned = {};

    function log(msg) { gs.info('[TMB] ' + msg); }
    function warnOnce(key, msg) { if (!warned[key]) { warned[key] = true; gs.warn('[TMB] NOTE: ' + msg); } }
    function count(table, what) {
        if (!stats[table]) stats[table] = { created: 0, existing: 0, failed: 0 };
        stats[table][what]++;
    }

    // True when there is no value to set.
    function blank(v) {
        if (v == null) return true;
        return ('' + v) == '';
    }

    // Find a record by its key fields; create it only if it does not exist. Returns the sys_id.
    function ensure(table, keys, values) {
        var gr = new GlideRecord(table);
        if (!gr.isValid()) { warnOnce(table, 'Table ' + table + ' does not exist on this instance - skipped.'); return ''; }
        var k, label = [];
        for (k in keys) {
            label.push(keys[k]);
            if (!gr.isValidField(k)) { warnOnce(table + '.' + k, 'Field ' + table + '.' + k + ' does not exist - skipped that record.'); return ''; }
            gr.addQuery(k, keys[k]);
        }
        gr.setLimit(1);
        gr.query();
        if (gr.next()) {
            // Already there (for example made by hand): fill only the fields that are still empty.
            var changed = false;
            for (k in values) {
                if (!blank(values[k])) {
                    if (gr.isValidField(k)) {
                        if (gr.getElement(k).nil()) {
                            gr.setValue(k, values[k]);
                            changed = true;
                        }
                    }
                }
            }
            if (changed) gr.update();
            count(table, 'existing');
            return gr.getUniqueValue() + '';
        }

        gr = new GlideRecord(table);
        gr.initialize();
        for (k in keys) gr.setValue(k, keys[k]);
        for (k in values) {
            if (!blank(values[k])) {
                if (gr.isValidField(k)) gr.setValue(k, values[k]);
                else warnOnce(table + '.' + k, 'Field ' + table + '.' + k + ' does not exist - left empty.');
            }
        }
        var id = gr.insert();
        if (!id) {
            count(table, 'failed');
            gs.warn('[TMB] FAILED to create ' + table + ' "' + label.join(' / ') + '": ' + gr.getLastErrorMessage());
            return '';
        }
        count(table, 'created');
        return id + '';
    }

    // ---------------------------------------------------------------- company
    var companyId = ensure('core_company', { name: COMPANY }, {
        city: 'Manchester', country: 'United Kingdom',
        notes: 'Fictional company used for a CMDB / CSDM portfolio project.'
    });

    // -------------------------------------------------------------- locations
    var locations = [
        ['Tamberline HQ - Manchester', 'Manchester'],
        ['Tamberline Data Centre - Leeds', 'Leeds'],
        ['Tamberline Distribution Centre - Birmingham', 'Birmingham']
    ];
    var storeCities = ['Manchester', 'Leeds', 'Birmingham', 'Liverpool', 'Sheffield', 'Bristol',
        'Newcastle', 'Nottingham', 'Glasgow', 'Edinburgh', 'Cardiff', 'London'];
    var i;
    for (i = 0; i < storeCities.length; i++) locations.push(['Tamberline Store - ' + storeCities[i], storeCities[i]]);
    var loc = {};
    for (i = 0; i < locations.length; i++) {
        loc[locations[i][0]] = ensure('cmn_location', { name: locations[i][0] },
            { city: locations[i][1], country: 'United Kingdom', company: companyId });
    }
    var HQ = loc['Tamberline HQ - Manchester'];

    // ------------------------------------------------------------ departments
    var deptNames = ['Retail Operations', 'E-commerce', 'Supply Chain', 'Finance', 'Human Resources',
        'Information Technology', 'Marketing', 'Customer Service'];
    var dept = {};
    for (i = 0; i < deptNames.length; i++) {
        dept[deptNames[i]] = ensure('cmn_department', { name: deptNames[i], company: companyId },
            { description: deptNames[i] + ' department of ' + COMPANY });
    }

    // ------------------------------------------------------------------ users
    // [first name, last name, job title, department]
    var people = [
        ['Amara', 'Whitlock', 'Chief Information Officer', 'Information Technology'],
        ['Tobias', 'Renner', 'Head of Infrastructure', 'Information Technology'],
        ['Priya', 'Nandakumar', 'Head of E-commerce', 'E-commerce'],
        ['Marcus', 'Oyelaran', 'Retail Operations Director', 'Retail Operations'],
        ['Helen', 'Castellane', 'Finance Director', 'Finance'],
        ['Joao', 'Figueira', 'Supply Chain Director', 'Supply Chain'],
        ['Sian', 'Broadbent', 'HR Director', 'Human Resources'],
        ['Kwame', 'Addison', 'Retail Applications Manager', 'Information Technology'],
        ['Lucia', 'Hartmann', 'E-commerce Engineering Lead', 'E-commerce'],
        ['Ravi', 'Deshmukh', 'Database Team Lead', 'Information Technology'],
        ['Elif', 'Kaplan', 'Network Team Lead', 'Information Technology'],
        ['Grace', 'Thornbury', 'Configuration Manager', 'Information Technology'],
        ['Owen', 'Marsh', 'Service Desk Manager', 'Information Technology'],
        ['Naomi', 'Fairweather', 'Marketing Director', 'Marketing'],
        ['Chen', 'Liwei', 'Cloud Platform Lead', 'Information Technology'],
        ['Isla', 'McAllister', 'Corporate Applications Manager', 'Information Technology']
    ];
    var user = {};
    for (i = 0; i < people.length; i++) {
        var p = people[i];
        var userName = (p[0] + '.' + p[1]).toLowerCase();
        user[userName] = ensure('sys_user', { user_name: userName }, {
            first_name: p[0], last_name: p[1], title: p[2], email: userName + EMAIL_DOMAIN,
            company: companyId, department: dept[p[3]], location: HQ, active: true
        });
    }

    // ----------------------------------------------------------------- groups
    // [group name, description, manager, [members]]
    var groups = [
        ['TMB Service Desk', 'First-line support for all Tamberline staff and stores.', 'owen.marsh', ['owen.marsh', 'grace.thornbury']],
        ['TMB Server Operations', 'Runs Windows and Linux servers in the Leeds data centre.', 'tobias.renner', ['tobias.renner', 'chen.liwei']],
        ['TMB Network Operations', 'Runs store, warehouse and data-centre networks.', 'elif.kaplan', ['elif.kaplan', 'tobias.renner']],
        ['TMB Database Administration', 'Runs PostgreSQL and SQL Server databases.', 'ravi.deshmukh', ['ravi.deshmukh', 'chen.liwei']],
        ['TMB Cloud Platform', 'Runs the virtualisation and cloud platform.', 'chen.liwei', ['chen.liwei', 'tobias.renner']],
        ['TMB Retail Application Support', 'Supports store, stock and warehouse applications.', 'kwame.addison', ['kwame.addison', 'owen.marsh']],
        ['TMB Corporate Application Support', 'Supports finance, HR, CRM and analytics applications.', 'isla.mcallister', ['isla.mcallister', 'kwame.addison']],
        ['TMB E-commerce Engineering', 'Builds and runs the Tamberline.com storefront.', 'lucia.hartmann', ['lucia.hartmann', 'priya.nandakumar']],
        ['TMB CMDB Data Governance', 'Owns CMDB data quality, CSDM alignment and certification.', 'grace.thornbury', ['grace.thornbury', 'amara.whitlock']],
        ['TMB Change Advisory Board', 'Approves normal changes to production services.', 'amara.whitlock', ['amara.whitlock', 'tobias.renner', 'grace.thornbury', 'kwame.addison']]
    ];
    for (i = 0; i < groups.length; i++) {
        var g = groups[i];
        var groupId = ensure('sys_user_group', { name: g[0] }, { description: g[1], manager: user[g[2]] });
        for (var m = 0; m < g[3].length; m++) {
            if (groupId) {
                if (user[g[3][m]]) ensure('sys_user_grmember', { group: groupId, user: user[g[3][m]] }, {});
            }
        }
    }

    // ---------------------------------------------------------------- summary
    log('================ FOUNDATION SEED COMPLETE ================');
    for (var t in stats) {
        log(t + ': created ' + stats[t].created + ', already existed ' + stats[t].existing + ', failed ' + stats[t].failed);
    }
    log('Expected on a first run: core_company 1, cmn_location 15, cmn_department 8, sys_user 16, sys_user_group 10, sys_user_grmember 22.');
})();
