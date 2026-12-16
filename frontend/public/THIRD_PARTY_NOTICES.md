# Third-Party Notices

This document identifies third-party software used by the Printer application.
It supplements, and does not replace, the project license in [LICENSE](LICENSE).

The project itself is MIT licensed. Its MIT license applies to Printer source code;
it does not apply to third-party components bundled or shipped with the application.

License and version information comes from the lockfiles:

- `frontend/package-lock.json`
- `backend/composer.lock`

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

### Apache-2.0 components

Apache-licensed components include `@techstark/opencv-js` and `rxjs`.
Apache-2.0 notices and license text must be preserved when distributing binary or packaged forms.

License text: https://www.apache.org/licenses/LICENSE-2.0

### Open Font License component

`@fontsource/material-icons` is licensed under SIL Open Font License 1.1.
Copyright notices and font license terms must remain with redistributed font files.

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

Production code can contain additional Composer transitive dependencies whose
copyright and license files remain in `backend/vendor/` after installation.

## Development dependencies

Test and build tools include PHPUnit, Faker, Mockery, Angular CLI, Vitest,
Prettier, Laravel Pint, Sebastian tools, and their transitive dependencies.
Their notices remain recorded in `frontend/package-lock.json` and `backend/composer.lock`.

## Runtime components

### MySQL

Docker Compose uses MySQL 8. MySQL and its Docker distribution are separate
components and are not covered by the Printer MIT license.

### PHP

PHP is distributed under the PHP License and is not covered by the Printer MIT license.

License information: https://www.php.net/license/3_01.txt

## Redistribution obligations

Before distributing source, Docker images, installers, archives, or a compiled frontend:

1. Preserve [LICENSE](LICENSE) and the project copyright notice.
2. Preserve upstream copyright, permission, attribution, and NOTICE files.
3. Preserve Apache-2.0 attribution and NOTICE requirements.
4. Preserve SIL Open Font License terms for Material Icons fonts.
5. Review MySQL container and GPL packaging terms.
6. Refresh this document when dependency versions or bundled assets change.

Recommended package reports:

```bash
cd frontend
npm ls --all
npx license-checker --summary
```

```bash
cd backend
composer licenses
```

Generated reports are review aids and do not replace upstream license text or legal review.
