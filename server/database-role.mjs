// The API may edit financial data and redeem invitations, but cannot issue them or administer the database.
export async function assertRuntimeRole(db) {
  const [access] = await db.$queryRaw`
    SELECT EXISTS (
      SELECT FROM pg_roles r WHERE pg_has_role(current_user, r.oid, 'MEMBER')
        AND (r.rolsuper OR r.rolcreatedb OR r.rolcreaterole OR r.rolreplication OR r.rolbypassrls
          OR left(r.rolname, 3) = 'pg_' OR r.rolname = 'nala_migrator'
          OR has_database_privilege(r.oid, current_database(), 'CREATE')
          OR has_schema_privilege(r.oid, current_schema(), 'CREATE')
          OR has_table_privilege(r.oid, '"RegistrationInvite"', 'INSERT,UPDATE,TRUNCATE,TRIGGER')
          OR has_any_column_privilege(r.oid, '"RegistrationInvite"', 'INSERT,UPDATE')
          OR has_table_privilege(r.oid, '"_prisma_migrations"', 'INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER')
          OR has_any_column_privilege(r.oid, '"_prisma_migrations"', 'INSERT,UPDATE'))
    ) OR EXISTS (
        SELECT FROM pg_class WHERE relnamespace = current_schema()::regnamespace
          AND relkind IN ('r','p','S') AND pg_has_role(current_user, relowner, 'MEMBER')
      ) AS elevated`;
  if (access.elevated) throw new Error("A API exige um papel de banco restrito. Aplique o provisionamento de segurança antes de iniciar.");
}
