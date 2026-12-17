This project maintains a large number of tests in order to ensure that this difficult syntax parsing does not regress when it changes.

Wikipedia examples in different languages are found in the `tests/_examples` folder

Tests that are not passing, but are worth looking at are kept in the `tests/_hmm` folder and run seperately with `pnpm test:hmm`

Tests that require a live network are found in the `tests/fetch` folder and run seperately with `pnpm test:fetch`

Tests that load every cached page into the DuckDB schemas in `schema/builds/duckdb` are in the `tests/db` folder and run with `pnpm test:db`

pnpm scripts:

- `test:unit` - end-to-end parser tests
- `test:types` - typescript setup
- `test:fetch` - tests that require network
- `test:db` - json output loaded into the DuckDB schemas
- `test:plugins` - all tests in ./plugins projects
- `test:all` - run types && fetch && unit && db && plugins && lint
- `test:hmm` - tests that aren't passing but should
