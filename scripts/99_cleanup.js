/*
 * Tamberline Retail Group - CLEANUP (only if you want to start Project 1 again from scratch)
 *
 * DELETES every CI whose Company is "Tamberline Retail Group" in the Project 1 classes, plus their relationships.
 * With INCLUDE_FOUNDATION = true it also deletes the Tamberline users, groups, departments, locations and company.
 *
 * It starts in DRY_RUN mode: it only lists what it WOULD delete. Read that list first.
 * To really delete, change DRY_RUN to false and run again. Deleted records cannot be brought back from this script.
 *
 * Where to run: All > System Definition > Scripts - Background  (scope: global)
 */
(function () {
    var DRY_RUN = true;              // true = list only, delete nothing
    var INCLUDE_FOUNDATION = false;  // true = also remove users, groups, departments, locations, company

    var COMPANY = 'Tamberline Retail Group';
    function log(msg) { gs.info('[TMB cleanup] ' + msg); }

    var company = new GlideRecord('core_company');
    if (!company.get('name', COMPANY)) { log('Company not found - nothing to clean up.'); return; }
    var companyId = company.getUniqueValue();

    function purge(table, field, operator, value) {
        var gr = new GlideRecord(table);
        if (!gr.isValid()) return;
        gr.addQuery(field, operator, value);
        gr.query();
        var n = 0;
        while (gr.next()) {
            n++;
            log((DRY_RUN ? 'would delete ' : 'deleting ') + table + ': ' + gr.getDisplayValue());
            if (!DRY_RUN) gr.deleteRecord();   // deleting a CI also removes its cmdb_rel_ci rows
        }
        log(table + ': ' + n + ' record(s)');
    }

    // Offerings first, then the services above them, then everything else.
    var ciTables = ['service_offering', 'cmdb_ci_service_business', 'cmdb_ci_service_technical', 'cmdb_ci_service_auto',
        'cmdb_ci_business_app', 'cmdb_ci_business_capability', 'cmdb_ci_linux_server'];
    for (var i = 0; i < ciTables.length; i++) purge(ciTables[i], 'company', '=', companyId);

    if (INCLUDE_FOUNDATION) {
        purge('sys_user_group', 'name', 'STARTSWITH', 'TMB ');
        purge('sys_user', 'email', 'ENDSWITH', '@tamberline.example');
        purge('cmn_department', 'company', '=', companyId);
        purge('cmn_location', 'company', '=', companyId);
        purge('core_company', 'sys_id', '=', companyId);
    }
    log(DRY_RUN ? 'DRY RUN finished - nothing was deleted.' : 'Cleanup finished.');
})();
