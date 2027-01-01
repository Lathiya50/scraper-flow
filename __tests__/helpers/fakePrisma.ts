/**
 * Small in-memory stand-in for the Prisma client, covering the query features
 * this app uses. It applies `where` for real, so a query that forgets `userId`
 * returns another user's rows here exactly as it would in Postgres. Every call
 * yields first, so concurrent code interleaves; single calls stay atomic, and
 * pg_advisory_xact_lock is honoured until its transaction ends.
 */
type Row = Record<string, any>;

const CHILDREN: Record<string, { model: string; key: string }> = {
  phases: { model: "executionPhase", key: "workflowExecutionId" },
  logs: { model: "executionLog", key: "executionPhaseId" },
};
const PARENTS: Record<string, { model: string; key: string }> = {
  workflow: { model: "workflow", key: "workflowId" },
  execution: { model: "workflowExecution", key: "workflowExecutionId" },
};
const DEFAULTS: Record<string, () => Row> = {
  workflow: () => ({ creditsCost: 0, cron: null, nextRunAt: null, executionPlan: null, lastRunId: null }),
  workflowExecution: () => ({ creditsConsumed: 0, createdAt: new Date() }),
  executionPhase: () => ({ startedAt: null, completedAt: null, creditsConsumed: null }),
  userBalance: () => ({ credits: 0 }),
};
const MODELS = [
  "workflow", "workflowExecution", "executionPhase", "executionLog",
  "userBalance", "userPurchase", "credential",
] as const;

const same = (a: any, b: any) =>
  a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b;

export function createFakePrisma() {
  const db: Record<(typeof MODELS)[number], Row[]> = {
    workflow: [], workflowExecution: [], executionPhase: [], executionLog: [],
    userBalance: [], userPurchase: [], credential: [],
  };
  const table = (model: string) => (db as Record<string, Row[]>)[model];
  let nextId = 1;
  const tick = () => new Promise<void>((resolve) => setImmediate(resolve));
  const notFound = () =>
    Object.assign(new Error("Record not found"), { code: "P2025" });

  const matchValue = (value: any, condition: any): boolean => {
    if (condition === undefined) return true;
    if (condition === null || typeof condition !== "object" || condition instanceof Date) {
      return same(value ?? null, condition);
    }
    return Object.entries(condition).every(([op, arg]: [string, any]) => {
      if (arg === undefined) return true;
      switch (op) {
        case "not": return !same(value ?? null, arg);
        case "in": return arg.includes(value);
        case "notIn": return value != null && !arg.includes(value);
        case "gte": return value != null && value >= arg;
        case "gt": return value != null && value > arg;
        case "lte": return value != null && value <= arg;
        case "lt": return value != null && value < arg;
        default: throw new Error(`fakePrisma: unsupported operator ${op}`);
      }
    });
  };
  const matches = (row: Row, where: Row = {}): boolean =>
    Object.entries(where).every(([field, condition]) => {
      if (field === "OR") return condition.some((c: Row) => matches(row, c));
      if (field === "userId_name") return matches(row, condition);
      if (CHILDREN[field]) {
        const { model, key } = CHILDREN[field];
        const children = table(model).filter((r) => r[key] === row.id);
        return !children.some((r) => matches(r, condition.none));
      }
      if (PARENTS[field]) {
        const { model, key } = PARENTS[field];
        return table(model).some((r) => r.id === row[key] && matches(r, condition));
      }
      return matchValue(row[field], condition);
    });

  const write = (row: Row, data: Row) => {
    for (const [field, value] of Object.entries(data)) {
      if (value === undefined || CHILDREN[field]) continue;
      if (value && typeof value === "object" && "increment" in value) row[field] += value.increment;
      else if (value && typeof value === "object" && "decrement" in value) row[field] -= value.decrement;
      else row[field] = value;
    }
    for (const [field, { model, key }] of Object.entries(CHILDREN)) {
      const nested = data[field]?.create ?? data[field]?.createMany?.data ?? [];
      for (const child of nested) insert(model, { ...child, [key]: row.id });
    }
  };
  const insert = (model: string, data: Row) => {
    const row: Row = { id: `${model}_${nextId++}`, ...DEFAULTS[model]?.() };
    write(row, data);
    table(model).push(row);
    return row;
  };

  const project = (model: string, row: Row, args: Row = {}): Row => {
    const shape = args.select ?? args.include;
    const out: Row = args.select ? {} : { ...row };
    for (const [field, spec] of Object.entries<any>(shape ?? {})) {
      if (!spec || field === "_count") continue;
      if (CHILDREN[field]) {
        const { model: child, key } = CHILDREN[field];
        const rows = table(child).filter((r) => r[key] === row.id && matches(r, spec.where));
        out[field] = sort(rows, spec.orderBy).map((r) => project(child, r, spec === true ? {} : spec));
      } else if (PARENTS[field]) {
        const { model: parent, key } = PARENTS[field];
        out[field] = table(parent).find((r) => r.id === row[key]) ?? null;
      } else out[field] = row[field];
    }
    return out;
  };
  const sort = (rows: Row[], orderBy?: Row | Row[]) => {
    const [[field, direction]] = Object.entries([orderBy ?? {}].flat()[0] ?? {}).concat([["", ""]]);
    if (!field) return rows;
    return [...rows].sort((a, b) => (a[field] > b[field] ? 1 : a[field] < b[field] ? -1 : 0) * (direction === "desc" ? -1 : 1));
  };

  const client: any = { db };
  for (const model of MODELS) {
    const find = (where: Row) => table(model).filter((row) => matches(row, where));
    const one = async (args: Row) => {
      await tick();
      const row = find(args.where)[0];
      return row ? project(model, row, args) : null;
    };
    client[model] = {
      findUnique: one,
      findFirst: one,
      findMany: async (args: Row = {}) => {
        await tick();
        const rows = sort(find(args.where), args.orderBy);
        const from = args.skip ?? 0;
        return rows.slice(from, args.take ? from + args.take : undefined).map((r) => project(model, r, args));
      },
      count: async (args: Row = {}) => {
        await tick();
        return find(args.where).length;
      },
      create: async (args: Row) => {
        await tick();
        return project(model, insert(model, args.data), args);
      },
      update: async (args: Row) => {
        await tick();
        const row = find(args.where)[0];
        if (!row) throw notFound();
        write(row, args.data);
        return project(model, row, args);
      },
      updateMany: async (args: Row) => {
        await tick();
        const rows = find(args.where);
        rows.forEach((row) => write(row, args.data));
        return { count: rows.length };
      },
      upsert: async (args: Row) => {
        await tick();
        const row = find(args.where)[0];
        if (!row) return project(model, insert(model, args.create), args);
        write(row, args.update);
        return project(model, row, args);
      },
      delete: async (args: Row) => {
        await tick();
        const row = find(args.where)[0];
        if (!row) throw notFound();
        table(model).splice(table(model).indexOf(row), 1);
        return row;
      },
    };
  }

  const locks = new Map<string, Promise<void>>();
  client.$transaction = async (run: ((tx: any) => Promise<any>) | Promise<any>[]) => {
    if (Array.isArray(run)) return Promise.all(run);
    const release: (() => void)[] = [];
    const snapshot = structuredClone(db);
    const tx = {
      ...client,
      $executeRaw: async (sql: TemplateStringsArray, key: string) => {
        if (!sql.join("").includes("pg_advisory_xact_lock")) throw new Error("fakePrisma: unsupported SQL");
        while (locks.has(key)) await locks.get(key);
        locks.set(key, new Promise((resolve) => release.push(() => { locks.delete(key); resolve(); })));
      },
    };
    try {
      return await run(tx);
    } catch (error) {
      // Good enough for tests that fail one transaction at a time
      Object.assign(db, snapshot);
      throw error;
    } finally {
      release.forEach((fn) => fn());
    }
  };
  client.reset = () => {
    for (const model of MODELS) db[model] = [];
  };
  return client as Record<string, any> & { db: typeof db; reset: () => void };
}
