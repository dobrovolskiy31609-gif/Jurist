"""Package SDK output and offline assets, then sign an API 26+ APK (v2, RSA/SHA-256).
Usage: python3 tools/package_apk.py compiled unsigned-input-key.p12 output.apk
Pass the keystore password through BUDGET_STORE_PASS. Never commit keystores.
Requires Python 3 and cryptography. Regular Android Studio builds use AGP instead.
"""
import hashlib
import io
import os
from pathlib import Path
import struct
import sys
import zipfile

from cryptography.hazmat.primitives import hashes, serialization as ser
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.primitives.serialization import pkcs12


def u32(n):
    return struct.pack('<I', n)


def length_prefixed(data):
    return u32(len(data)) + data


def package(compiled):
    data = io.BytesIO()
    assets = Path(__file__).resolve().parents[1] / 'app/src/main/assets'
    with zipfile.ZipFile(data, 'w') as archive:
        for folder, prefix in ((compiled, ''), (assets, 'assets/')):
            for file in sorted(folder.rglob('*')):
                if not file.is_file():
                    continue
                path = prefix + file.relative_to(folder).as_posix()
                if not prefix and not (path in ('AndroidManifest.xml', 'classes.dex', 'resources.arsc')
                                       or path.startswith('res/')):
                    continue
                info = zipfile.ZipInfo(path, date_time=(2026, 1, 1, 0, 0, 0))
                # All uncompressed entries must start at aligned file offsets.
                if path in ('resources.arsc', 'classes.dex'):
                    pad = -(data.tell() + 30 + len(path.encode())) % 4
                    if pad:
                        # Account for the six-byte alignment header.
                        pad = (pad-6) % 4
                        info.extra = struct.pack('<HHH', 0xd935, 2+pad, 4) + b'\0'*pad
                else:
                    info.compress_type = zipfile.ZIP_DEFLATED
                archive.writestr(info, file.read_bytes())
    return data.getvalue()


def sign(archive, private, cert):
    assert isinstance(private, rsa.RSAPrivateKey)
    assert private.public_key().public_numbers() == cert.public_key().public_numbers()
    eocd = archive.rindex(b'PK\x05\x06')
    central = struct.unpack_from('<I', archive, eocd+16)[0]
    sections = (archive[:central], archive[central:eocd], archive[eocd:])
    digest_list = []
    for section in sections:
        for offset in range(0, len(section), 1048576):
            chunk = section[offset:offset+1048576]
            digest_list.append(hashlib.sha256(b'\xa5' + length_prefixed(chunk)).digest())
    digest = hashlib.sha256(b'\x5a' + u32(len(digest_list)) + b''.join(digest_list)).digest()
    lp = length_prefixed
    alg = u32(0x0103)
    signed_data = lp(lp(alg + lp(digest))) + lp(lp(cert.public_bytes(ser.Encoding.DER))) + lp(b'')
    signature = private.sign(signed_data, padding.PKCS1v15(), hashes.SHA256())
    public = private.public_key().public_bytes(ser.Encoding.DER, ser.PublicFormat.SubjectPublicKeyInfo)
    signer = lp(signed_data) + lp(lp(alg+lp(signature))) + lp(public)
    entry = u32(0x7109871a) + lp(lp(signer))
    pair = struct.pack('<Q', len(entry)) + entry
    size = struct.pack('<Q', len(pair)+24)
    block = size + pair + size + b'APK Sig Block 42'
    return sections[0] + block + sections[1] + sections[2][:16] + u32(central+len(block)) + sections[2][20:]


if __name__ == '__main__':
    source, key_file, target = map(Path, sys.argv[1:])
    private, certificate, _ = pkcs12.load_key_and_certificates(
        key_file.read_bytes(), os.environ['BUDGET_STORE_PASS'].encode())
    target.write_bytes(sign(package(source), private, certificate))
