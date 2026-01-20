#!/usr/bin/env node
/**
 * Migration runner for Word Unwind Daily
 * Runs schema.sql and rls.sql against the app-specific Supabase instance
 * Usage: node supabase/migrate.js
 * Requires: DATABASE_URL environment variable
 */

const { readFileSync } = require('fs');
const { join } = require('path');

async function runMigrations() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    console.log('DATABASE_URL not set. Skipping migrations.');
    console.log('To run migrations, set DATABASE_URL and run: node supabase/migrate.js');
    process.exit(0);
  }

  // Dynamic import for pg
  let pg;
  try {
    pg = require('pg');
  } catch {
    console.log('pg module not installed. Installing...');
    const { execSync } = require('child_process');
    execSync('npm install pg --save-dev', { stdio: 'inherit' });
    pg = require('pg');
  }

  const { Client } = pg;
  const client = new Client({ connectionString: databaseUrl });

  try {
    console.log('Connecting to database...');
    await client.connect();

    // Read and run schema.sql
    console.log('Running schema.sql...');
    const schemaPath = join(__dirname, 'schema.sql');
    const schemaSql = readFileSync(schemaPath, 'utf8');
    await client.query(schemaSql);
    console.log('Schema created successfully.');

    // Read and run rls.sql
    console.log('Running rls.sql...');
    const rlsPath = join(__dirname, 'rls.sql');
    const rlsSql = readFileSync(rlsPath, 'utf8');
    await client.query(rlsSql);
    console.log('RLS policies applied successfully.');

    console.log('Migrations completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

runMigrations();
