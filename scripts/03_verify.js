/*
 * Tamberline Retail Group - Project 1 - Script 3 of 3: VERIFY (read-only)
 * Prints a scorecard of the CSDM model: record counts, ownership completeness, and structural gaps.
 * It changes nothing, so run it as often as you like.
 *
 * Where to run: All > System Definition > Scripts - Background  (scope: global)
 */
(function () {
    var COMPANY = 'Tamberline Retail Group';
    var problems = 0;

    function log(msg) { gs.info('[TMB] ' + msg); }
    function pad(text, width) { text = text + ''; while (text.length < width) text += ' '; return text; }

    var company = new GlideRecord('core_company');
    if (!company.get('name', COMPANY)) { gs.error('[TMB] Company not found - run scripts 01 and 02 first.'); return; }
    var companyId = company.getUniqueValue();

    function records(table) {
        var gr = new GlideRecord(table);
        if (!gr.isValid()) return null;
        gr.addQuery('company', companyId);
        gr.orderBy('name');
        gr.query();
        return gr;
    }

    // Does this CI have a relationship where it is the parent/child of a CI of one of the given classes?
    function hasRel(ciId, myRole, otherClasses) {
        var other = myRole == 'parent' ? 'child' : 'parent';
        var r = new GlideRecord('cmdb_rel_ci');
        r.addQuery(myRole, ciId);
        r.addQuery(other + '.sys_class_name', 'IN', otherClasses.join(','));
        r.setLimit(1);
        r.query();
        return r.hasNext();
    }
    function hasAnyRel(ciId, otherClasses) {
        if (hasRel(ciId, 'parent', otherClasses)) return true;
        return hasRel(ciId, 'child', otherClasses);
    }

    function check(title, table, expected, requiredFields, structural) {
        var gr = records(table);
        if (gr == null) { log(pad(title, 26) + 'TABLE MISSING (' + table + ')'); problems++; return; }
        var total = 0, filled = 0, possible = 0, gaps = [], names = {}, f;
        while (gr.next()) {
            total++;
            var n = gr.getValue('name');
            if (names[n]) gaps.push('duplicate name: ' + n);
            names[n] = true;
            for (f = 0; f < requiredFields.length; f++) {
                if (gr.isValidField(requiredFields[f])) {
                    possible++;
                    if (!gr.getElement(requiredFields[f]).nil()) filled++;
                    else gaps.push(n + ' - empty ' + requiredFields[f]);
                }
            }
            if (structural) {
                var gap = structural(gr);
                if (gap) gaps.push(n + ' - ' + gap);
            }
        }
        var pct = possible ? Math.round(100 * filled / possible) : 100;
        var status = 'CHECK';
        if (total == expected) {
            if (gaps.length == 0) status = 'OK  ';
        }
        log(status + ' ' + pad(title, 26) + pad(total + ' of ' + expected, 10) + 'completeness ' + pct + '%');
        for (var g = 0; g < gaps.length; g++) { log('        gap: ' + gaps[g]); problems++; }
        if (total != expected) problems++;
    }

    var APP_SVC = ['cmdb_ci_service_auto', 'cmdb_ci_service_discovered', 'cmdb_ci_service_calculated', 'cmdb_ci_query_based_service', 'cmdb_ci_service_by_tags'];

    log('================ TAMBERLINE CSDM SCORECARD ================');
    check('Business capabilities', 'cmdb_ci_business_capability', 8, ['owned_by'], function (gr) {
        return hasAnyRel(gr.getUniqueValue(), ['cmdb_ci_business_app']) ? '' : 'no business application provides this capability';
    });
    check('Business applications', 'cmdb_ci_business_app', 8, ['owned_by', 'it_application_owner', 'support_group'], function (gr) {
        var id = gr.getUniqueValue();
        if (!hasAnyRel(id, ['cmdb_ci_business_capability'])) return 'not linked to a business capability';
        return hasRel(id, 'parent', APP_SVC) ? '' : 'has no application service (nothing is deployed)';
    });
    check('Application services', 'cmdb_ci_service_auto', 13, ['owned_by', 'support_group', 'managed_by_group', 'change_control'], function (gr) {
        var id = gr.getUniqueValue();
        if (!hasRel(id, 'child', ['cmdb_ci_business_app'])) return 'not linked to a business application';
        if ((gr.getValue('name') + '').indexOf('- PROD') > -1) {
            if (!hasRel(id, 'child', ['service_offering'])) return 'production service with no service offering depending on it';
        }
        if (gr.getDisplayValue('operational_status') != 'Operational') return 'operational status is ' + gr.getDisplayValue('operational_status') + ', expected Operational';
        return '';
    });
    check('Business services', 'cmdb_ci_service_business', 5, ['owned_by'], null);
    check('Technical services', 'cmdb_ci_service_technical', 4, ['owned_by'], null);
    check('Service offerings', 'service_offering', 12, ['parent', 'owned_by'], null);
    check('Linux servers', 'cmdb_ci_linux_server', 4, ['support_group', 'location'], function (gr) {
        return hasRel(gr.getUniqueValue(), 'child', APP_SVC) ? '' : 'orphan: no application service depends on it';
    });

    // Offerings must have a parent service of the right kind.
    var off = records('service_offering');
    var bizOff = 0, techOff = 0;
    if (off) {
        while (off.next()) {
            var parentClass = off.parent.sys_class_name + '';
            if (parentClass == 'cmdb_ci_service_business') bizOff++;
            else if (parentClass == 'cmdb_ci_service_technical') techOff++;
        }
    }
    log('     Offerings by parent: ' + bizOff + ' business (expect 5), ' + techOff + ' technical (expect 7)');
    if (bizOff != 5) problems++;
    else if (techOff != 7) problems++;

    var rel = new GlideAggregate('cmdb_rel_ci');
    rel.addQuery('parent.company', companyId);
    rel.addAggregate('COUNT', 'type');
    rel.groupBy('type');
    rel.query();
    log('---- Relationships where the parent is a Tamberline CI ----');
    while (rel.next()) log('     ' + pad(rel.getDisplayValue('type'), 30) + rel.getAggregate('COUNT', 'type'));

    if (problems == 0) log('RESULT: model is complete. No gaps found.');
    else log('RESULT: ' + problems + ' item(s) to look at above. Fix them, then run this script again.');
})();
