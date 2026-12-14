# Changelog

## 20.0.2.3.2

- Add support for Odoo 20 with the same backup and restore workflows and interface as the Odoo 19 release.

## 19.0.2.3.2

- Add support for Odoo 19 with the same backup and restore workflows and interface as the Odoo 18 release.

## 18.0.2.3.2

- Use the dedicated BucketPilot API host. Keep conditional object uploads and per-file confirmation across supported storage providers.
- Process restores in parallel and skip files already present before making storage requests.
- Add file search, status filters and pagination to backup and restore details.
- Align backup timestamps and improve scheduled worker status detection.

## 18.0.2.3.1

- Restore conditional uploads and individual object confirmations for Amazon S3, Cloudflare R2, and Google Cloud Storage.

## 18.0.2.3.0

- Reuse signed folder upload policies on Amazon S3 to cut signing requests while keeping independent objects.
- Request one index refresh after transfers on Amazon S3, Cloudflare R2, and Google Cloud Storage, with individual confirmations as a fallback.

## 18.0.2.2.1

- Store each file as a separate object for new backups and retain restore support for existing ZIP backups.

## 18.0.2.2.0

- Package new backups in ZIP archives to reduce storage requests while keeping individual file activity and restore.
- Start the Odoo backup scheduled action when a manual backup is queued.

## 18.0.2.1.2

- Keep schedule editing available after a past one-time date is rejected, and validate only the active timing fields.
- Find exact filestore filenames directly and continue nested searches across directory batches.

## 18.0.2.1.1

- Review individual-file and all-file restores in a dialog and record the reason before queuing.
- Show live restore stages and transfer progress, with a searchable restore history.
- Align Restore History with Backup History and show pending and running schedules first by default.

## 18.0.2.1.0

- Restore a confirmed file, source folder, or finished backup to its original filestore paths without overwriting local files.
- Show the exact object key in Backup History and track background restore progress and file outcomes in Restore History.

## 18.0.2.0.0

- Discover the Odoo filestore root automatically and browse folders and files from that level.
- Upload individually selected filestore files by filename without their parent directories.
- Upload files from a single filestore folder directly under the backup destination, preserving its internal paths.
- Support an optional administrator-configured source directory without a Git dependency.
- Allow a server-designated database's Odoo Settings administrators to back up the full filestore. Other databases have access to their own folder.
- Require source reselection for existing plans before running them against the new source.

## 18.0.1.0.0

First public release of BucketPilot for Odoo 18.

- Connect a BucketPilot workspace and browse its storage buckets inside Odoo.
- Build file backups with Git ignore rules, source selections and protected paths.
- Run backups on demand or on a schedule, and monitor execution and file checkpoints.
- Detect the source root in standard installations and allow an explicit path for custom layouts.
- Send optional HTML completion reports through Odoo's outgoing mail configuration.
- Include short Arabic and English installation guides.

The earlier builds using `18.0.1.1.0` and `18.0.1.1.1` were development snapshots.
