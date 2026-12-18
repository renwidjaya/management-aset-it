// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ambilEnv, ambilKonfigDb, resetCacheEnv } from "@/lib/config/env";

const awal = { ...process.env };

beforeEach(() => resetCacheEnv());
afterEach(() => {
  process.env = { ...awal };
  resetCacheEnv();
});

describe("konfigurasi lingkungan", () => {
  it("menolak DATABASE_URL yang kosong tanpa membocorkan nilai", () => {
    delete process.env.DATABASE_URL;
    expect(() => ambilEnv()).toThrow(/DATABASE_URL/);
  });

  it("menolak skema selain mysql://", () => {
    process.env.DATABASE_URL = "postgres://u:rahasia@localhost/db";
    try {
      ambilEnv();
      throw new Error("seharusnya gagal");
    } catch (e) {
      expect(String(e)).toMatch(/mysql:\/\//);
      expect(String(e)).not.toContain("rahasia");
    }
  });

  it("mengurai DATABASE_URL termasuk password ber-URL-encode", () => {
    process.env.DATABASE_URL = "mysql://aset_user:p%40ss%23word@localhost:3307/db_management_aset_it";
    const k = ambilKonfigDb();
    expect(k).toMatchObject({
      host: "localhost",
      port: 3307,
      user: "aset_user",
      password: "p@ss#word",
      database: "db_management_aset_it",
      timezone: "+07:00",
    });
  });

  it("memakai port 3306 bila tidak disebut", () => {
    process.env.DATABASE_URL = "mysql://u:p@127.0.0.1/db_management_aset_it";
    expect(ambilKonfigDb().port).toBe(3306);
  });
});
