"""Rebuild distribution files inside the pinned Linux image, never on the host.

Mount this file at /runtime.py read-only, output directory at /out.
No layer exports: include only the modules/file names below.
"""
from pathlib import Path
import platform
import tarfile
import sys

IMAGE="python:3.13-alpine@sha256:2dafa4c95926379dcc636436837cce19e084c7c42cf65f141e011529febca06e"
assert sys.version_info[:3]==(3,13,18)
machine=platform.machine()
arch={"x86_64":"amd64","aarch64":"arm64"}[machine]
lib=Path("/usr/local/lib/python3.13")
out=Path("/out")
assert (out.is_dir() and Path("/etc/alpine-release").is_file())


def pack(name,files):
    with tarfile.open(out/(name+".tar.xz"),"w:xz",preset=4,dereference=True) as tar:
        tmp=tarfile.TarInfo("tmp")
        tmp.type=tarfile.DIRTYPE
        tmp.mode=0o1777
        tar.addfile(tmp)
        for dst,src in sorted(files.items()):
            info=tar.gettarinfo(str(src),arcname=dst.lstrip("/"))
            assert info.isreg() and ".." not in info.name.split("/")
            info.mtime=info.uid=info.gid=0
            info.uname=info.gname=""
            info.mode=0o755 if "/bin/" in dst or dst.startswith("/lib/") else 0o644
            with src.open("rb") as f:
                tar.addfile(info,f)
    print(name,len(files),flush=True)


if arch=="amd64":
    shared={}
    for p in lib.rglob("*.py"):
        parts=p.relative_to(lib).parts
        if parts[0] not in ("site-packages","ensurepip","tkinter","turtledemo","idlelib","test","venv",
                            "lib2to3","distutils","pydoc_data","ctypes","_pyrepl","config-3.13-x86_64-linux-musl") and not p.name.startswith("_sysconfigdata"):
            shared[str(p)]=p
    for p in Path("/usr/share/zoneinfo").rglob("*"):
        if p.is_file():
            shared[str(p)]=p
    shared[str(lib/"LICENSE.txt")]=lib/"LICENSE.txt"
    pack("common",shared)

native={}
for path in ["/usr/local/bin/python3.13","/usr/local/lib/libpython3.13.so.1.0",
             f"/lib/ld-musl-{machine}.so.1", "/usr/lib/libsqlite3.so.0","/usr/lib/libz.so.1"]:
    p=Path(path)
    if not p.exists() and path.endswith("libz.so.1"):
        p=Path("/lib/libz.so.1")
    native[path]=p
native["/usr/local/bin/python"]=Path("/usr/local/bin/python3.13")
for p in lib.glob("_sysconfigdata*.py"):
    native[str(p)]=p
for name in """_asyncio _bisect _blake2 _codecs_cn _codecs_hk _codecs_iso2022 _codecs_jp
_codecs_kr _codecs_tw _contextvars _csv _datetime _decimal _heapq _json _md5 _multibytecodec
_opcode _pickle _posixsubprocess _queue _random _sha1 _sha2 _sha3 _socket _sqlite3 _statistics
_struct _zoneinfo array binascii cmath fcntl grp math mmap resource select termios unicodedata zlib""".split():
    (p,)=(lib/"lib-dynload").glob(name+".*.so")
    native[str(p)]=p
pack(arch,native)
