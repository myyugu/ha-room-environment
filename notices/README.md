# Bundled runtime

The application uses a reduced set of files from the official Python Linux image pinned in tools/runtime.py. Only the listed interpreter, standard library, runtime libraries, and time zone database are copied. No host files, package manager, shell or build tools are copied. Application code is separate. These files are for this application, not a full Python distribution.

- CPython 3.13.18, including the standard library and its notices. The original LICENSE.txt is installed at /usr/local/lib/python3.13/LICENSE.txt from common.tar.
- musl 1.2.6, see [copyright and license](musl.txt).
- zlib 1.4, see [notice](zlib.txt).
- SQLite 3.54.1, [public domain](https://sqlite.org/copyright.html).
- IANA tzdata 2026f, public domain data.

Keep the archives as plain tar. Some HAOS builders do not include xz. Git handles compression during transfer.

The checksum list in this directory covers room_environment/runtime. Check and refresh the pinned source and bundled notices before upgrading Python or the Linux distribution. Ordinary changes to the app do not need new archives.

## Rebuild on a developer host

Run from the repository root with Docker and amd64/arm64 support. Pulling this developer image requires Docker Hub. HAOS builds the application using the archives in Git.

```sh
image=python:3.13-alpine@sha256:2dafa4c95926379dcc636436837cce19e084c7c42cf65f141e011529febca06e
for arch in amd64 arm64; do
  docker pull --platform linux/$arch "$image"
  docker run --rm --network none --pull=never --platform linux/$arch \
    -v "$PWD/tools/runtime.py:/runtime.py:ro" \
    -v "$PWD/room_environment/runtime:/out" "$image" python /runtime.py
  docker buildx build --platform linux/$arch --pull --no-cache --network=none \
    --load -t room-test:$arch room_environment
  docker run --rm --network none --platform linux/$arch \
    -v "$PWD/tests:/tests:ro" room-test:$arch python -m unittest discover -s /tests
done
sha256sum -c notices/SHA256SUMS
```
