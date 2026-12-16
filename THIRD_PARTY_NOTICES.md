# Third-Party Notices

This document identifies third-party software used by the Printer application.
It supplements, and does not replace, the project license in [LICENSE](LICENSE).

The project itself is MIT licensed. Its MIT license applies to Printer source code;
it does not apply to third-party components bundled or shipped with the application.

License and version information below comes from the checked-in lockfiles:

- [frontend/package.json](frontend/package.json)
- [frontend/package-lock.json](frontend/package-lock.json)
- [backend/composer.json](backend/composer.json)
- [backend/composer.lock](backend/composer.lock)

## Frontend dependencies

| Package | Resolved version | License |
|---|---:|---|
| `@angular/animations` | 21.2.27 | MIT |
| `@angular/cdk` | 21.2.14 | MIT |
| `@angular/common` | 21.2.26 | MIT |
| `@angular/compiler` | 21.2.26 | MIT |
| `@angular/core` | 21.2.26 | MIT |
| `@angular/forms` | 21.2.26 | MIT |
| `@angular/material` | 21.2.14 | MIT |
| `@angular/platform-browser` | 21.2.26 | MIT |
| `@angular/router` | 21.2.26 | MIT |
| `@fontsource/material-icons` | 5.3.1 | SIL Open Font License 1.1 |
| `@techstark/opencv-js` | 5.0.0-release.1 | Apache License 2.0 |
| `jscanify` | 1.4.3 | MIT |
| `jspdf` | 4.2.1 | MIT |
| `rxjs` | 7.8.2 | Apache License 2.0 |
| `tslib` | 2.9.1 | 0BSD |

Angular, Angular CDK, Angular Material, jsPDF, jScanify, and tslib remain subject to
their upstream copyright notices and license terms. Installed package directories
should retain their own `LICENSE`, `NOTICE`, copyright, and attribution files.

### Apache-2.0 components

The following direct dependencies declare Apache License 2.0:

- `@techstark/opencv-js`
- `rxjs`

Apache-2.0 notices, copyright statements, and license text must be preserved when
redistributing binary or packaged forms that include these components.

License text: https://www.apache.org/licenses/LICENSE-2.0

### Open Font License component

`@fontsource/material-icons` is licensed under the SIL Open Font License 1.1.
The font license and copyright notice must remain with redistributed font files.

License text: https://openfontlicense.org/open-font-license-official-text/

## Backend dependencies

| Package | Resolved version | License |
|---|---:|---|
| `laravel/framework` | 12.72.0 | MIT |
| `laravel/sanctum` | 4.4.0 | MIT |
| `laravel/tinker` | 2.11.1 | MIT |
| `guzzlehttp/guzzle` | 7.16.1 | MIT |
| `league/flysystem` | 3.36.0 | MIT |
| `monolog/monolog` | 3.13.0 | MIT |
| `nesbot/carbon` | 3.15.1 | MIT |
| `psy/psysh` | 0.12.24 | MIT |
| `vlucas/phpdotenv` | 5.8.0 | BSD-3-Clause |
| `league/commonmark` | 2.10.7 | BSD-3-Clause |
| `phpoption/phpoption` | 1.10.0 | Apache-2.0 |
| `nette/schema` | 1.4.0 | BSD-3-Clause / GPL-2.0-only / GPL-3.0-only |
| `nette/utils` | 4.1.6 | BSD-3-Clause / GPL-2.0-only / GPL-3.0-only |

Exact package license metadata is also available in `backend/composer.lock`.
Production code can contain additional Composer transitive dependencies whose
copyright and license files remain in `backend/vendor/` after installation.

## Development dependencies

Development tools and test dependencies are not intended to execute as application
runtime components, but they may be included in source distributions. Their notices
and licenses remain recorded in `frontend/package-lock.json` and
`backend/composer.lock`.

Examples include PHPUnit, Faker, Mockery, Angular CLI, Vitest, Prettier, Laravel Pint,
Sebastian tools, and their transitive dependencies.

## Runtime and infrastructure components

### MySQL

Docker Compose uses MySQL 8. MySQL and its Docker distribution are separate software
components and are not covered by the Printer MIT license.

Do not replace or rewrite MySQL copyright or license notices supplied by the
MySQL distribution or container image.

### PHP

PHP is distributed under the PHP License. Its license does not come from the Printer
project and must be retained according to the PHP distribution terms.

License information: https://www.php.net/license/3_01.txt

## Redistribution obligations

Before distributing source, Docker images, installers, archives, or a compiled frontend:

1. Preserve the [LICENSE](LICENSE) file and the project copyright notice.
2. Preserve upstream copyright, permission, attribution, and NOTICE files for third-party
   packages included in the distribution.
3. Preserve Apache-2.0 attribution and NOTICE requirements for Apache licensed components.
4. Preserve SIL Open Font License terms for Material Icons font files.
5. Review MySQL packaging terms and GPL obligations for distributed container images.
6. Rebuild or refresh this document when dependency versions or bundled assets change.
7. Regenerate package-license reports from the exact installed dependency versions.

Recommended verification commands:

```bash
cd frontend
npm ls --all
npx license-checker --summary
```

```bash
cd backend
composer licenses
```

Generated reports should be reviewed by the distributor. They are not a replacement
for license text, source notices, or legal review.
