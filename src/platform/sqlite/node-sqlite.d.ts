import 'node:sqlite';

// @types/node only declares the deprecated name `DatabaseSync`; Node 26 calls the class `Database`.
declare module 'node:sqlite' {
  class Database extends DatabaseSync {}
}
