import { ExecutionEnvironment } from "@/types/executor";
import { DatabaseQueryTask } from "../task/DatabaseQuery";
import { Pool } from "pg";
import * as mysql from "mysql2/promise";
import { Database } from "sqlite3";

export async function DatabaseQueryExecutor(
  environment: ExecutionEnvironment<typeof DatabaseQueryTask>
): Promise<boolean> {
  try {
    const databaseCredentials = environment.getInput("Database credentials");
    const queryType = environment.getInput("Query type");
    const query = environment.getInput("Query");

    // Validate required fields
    if (!databaseCredentials) {
      environment.log.error("Database credentials are required");
      return false;
    }

    if (!queryType) {
      environment.log.error("Query type is required");
      return false;
    }

    if (!query) {
      environment.log.error("Query is required");
      return false;
    } // Parse database credentials (now properly formatted by credential system)
    let dbConfig: any;
    try {
      dbConfig = JSON.parse(databaseCredentials);
    } catch (e) {
      environment.log.error(
        "Invalid database credentials format. Expected properly formatted database credentials"
      );
      return false;
    }

    const { type: databaseType, connectionString } = dbConfig;

    if (!databaseType || !connectionString) {
      environment.log.error(
        "Database credentials must include: type, connectionString"
      );
      return false;
    }

    environment.log.info(
      `Executing ${queryType} query on ${databaseType} database`
    );

    let result: any;
    let rowsAffected = 0;

    switch (databaseType) {
      case "postgresql": {
        const pool = new Pool({ connectionString });
        try {
          const queryResult = await pool.query(query);
          result = queryResult.rows;
          rowsAffected = queryResult.rowCount || 0;
        } finally {
          await pool.end();
        }
        break;
      }

      case "mysql": {
        const connection = await mysql.createConnection(connectionString);
        try {
          const [rows, fields] = await connection.execute(query);
          result = rows;
          rowsAffected = Array.isArray(rows)
            ? rows.length
            : (rows as any).affectedRows || 0;
        } finally {
          await connection.end();
        }
        break;
      }

      case "sqlite": {
        result = await new Promise((resolve, reject) => {
          const db = new Database(connectionString);

          if (queryType === "select") {
            db.all(query, (err: any, rows: any) => {
              if (err) reject(err);
              else {
                rowsAffected = rows.length;
                resolve(rows);
              }
              db.close();
            });
          } else {
            db.run(query, function (this: any, err: any) {
              if (err) reject(err);
              else {
                rowsAffected = this.changes;
                resolve({
                  affectedRows: this.changes,
                  lastID: this.lastID,
                });
              }
              db.close();
            });
          }
        });
        break;
      }

      default:
        environment.log.error(`Unsupported database type: ${databaseType}`);
        return false;
    }

    // Set outputs based on query type
    if (queryType === "select") {
      environment.setOutput("Query result", JSON.stringify(result, null, 2));
      environment.setOutput("Rows affected", rowsAffected.toString());
    } else {
      environment.setOutput("Query result", JSON.stringify(result, null, 2));
      environment.setOutput("Rows affected", rowsAffected.toString());
    }

    environment.log.info(
      queryType === "select"
        ? `Query executed successfully. Returned ${rowsAffected} rows`
        : `Query executed successfully. Affected ${rowsAffected} rows`
    );

    return true;
  } catch (e: any) {
    environment.log.error(`Database query failed: ${e.message}`);
    return false;
  }
}
