# Check Registered Ports Before Starting Apps

Before starting any backend, frontend, or database service in this workspace:

1. **Read `./lemon/ports.json`** (at the repository root) to look up the app's registered `port`, `host`, `healthUrl`, and `projectarium.apiUrl`.
2. **Reuse the registered port** from `./lemon/ports.json` (do not pick a random or conflicting port).
3. **Check if the port is already in use** (host process or Docker container) and check Projectarium (`http://127.0.0.1:3200/api/projectarium/projects`, UI at `http://192.168.1.100:8088/projectarium`) if available.
4. **Ensure `PROJECTARIUM_URL=http://127.0.0.1:3200/api`** is set in `.env` / environment when starting `lemon-watchers` (`3040`) or `feed-watchers` (`5182`) so they lease and heartbeat on their registered port.
5. **Keep `./lemon/ports.json` updated** whenever a new service or port is added or changed.
