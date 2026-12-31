"""Lab equipment: loads the x86-64 executable's two segments into this process, calls its frame(t) routine directly,
and writes its memory for the tests to compare with the model.
python3 tools/native-frames.py <executable> <out-dir> t1 t2 ..."""
import ctypes, mmap, struct, sys, time
elf = open(sys.argv[1], "rb").read(); out = sys.argv[2]
libc = ctypes.CDLL(None, use_errno=True); libc.mmap.restype = ctypes.c_void_p
libc.mmap.argtypes = [ctypes.c_void_p, ctypes.c_size_t, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_long]
phoff, phnum = struct.unpack_from("<Q", elf, 32)[0], struct.unpack_from("<H", elf, 56)[0]
for i in range(phnum):
    kind, flags, off, va, _, filesz, memsz, _ = struct.unpack_from("<IIQQQQQQ", elf, phoff + 56 * i)
    if kind != 1: continue
    size = (memsz + 4095) & -4096  # MAP_PRIVATE | MAP_ANONYMOUS | MAP_FIXED_NOREPLACE
    if libc.mmap(va, size, mmap.PROT_READ | mmap.PROT_WRITE, 0x100022, -1, 0) != va: sys.exit(f"cannot map {va:#x}")
    ctypes.memmove(va, elf[off:off + filesz], filesz)
    libc.mprotect(ctypes.c_void_p(va), size, (4 if flags & 1 else 0) | (2 if flags & 2 else 0) | 1)
frame = ctypes.CFUNCTYPE(None, ctypes.c_int)(struct.unpack_from("<I", elf, struct.unpack_from("<Q", elf, 24)[0] - 0x8000000 + 5)[0])  # the address start calls
M = 0x20000000
for t in map(int, sys.argv[3:]):
    s = time.perf_counter(); frame(t); ms = (time.perf_counter() - s) * 1000
    for name, at, size in (("out", 0, 1 << 20), ("H", 0x100000, 1 << 22), ("C", 0x900000, 512 * 258 * 4), ("B", 0x9A0000, 65536), ("T", 0x500000, 1 << 22)):
        if name != "T" or t == int(sys.argv[3]): open(f"{out}/{name}{t}", "wb").write(ctypes.string_at(M + at, size))
    print(t, f"{ms:.1f} ms")
