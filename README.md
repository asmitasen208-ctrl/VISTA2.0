# VISTA 2.0

## Optical File Transfer System

A browser-based optical communication prototype
that transfers files between devices through
animated QR codes and camera-based decoding.

## Live Demo

[Launch VISTA 2.0](https://asmitasen208-ctrl.github.io/VISTA2.0/)

## Key Features

- Animated QR-based data transmission
- Multi-frame file reconstruction
- Optional AES-256-GCM encryption
- PBKDF2 password-based key derivation
- SHA-256 file integrity verification
- Incorrect password rejection
- Duplicate and missing frame detection
- Transfer speed and elapsed time metrics
- Adjustable QR streaming speed
- Responsive interface and dark mode
- Local file processing without server uploads

## System Architecture

File Selection
    ↓
SHA-256 Hash Generation
    ↓
Optional AES Encryption
    ↓
Chunking and Base64 Encoding
    ↓
Animated QR Transmission
    ↓
Camera-Based Decoding
    ↓
Reassembly and Decryption
    ↓
Integrity Verification
    ↓
File Download

## Technology Stack

- HTML5, CSS3 and JavaScript
- Web Cryptography API
- HTML5 QR Code
- GitHub Pages

Initial prototype: Python and OpenCV.

## Test Results

| Test | Result |
|---|---|
| Single-frame TXT transfer | Passed |
| Multi-frame TXT transfer | Passed |
| Transfer with Wi-Fi disabled | Passed |
| Encrypted file transfer | Passed |
| Incorrect password rejection | Passed |
| Correct password decryption | Passed |
| SHA-256 verification | Passed |

## Limitations

- Initial page and library loading requires internet.
- Camera quality affects transmission speed.
- Large-file performance is not yet validated.
- The receiver currently limits transfers to
  30,000 frames.
- Unencrypted hashes verify integrity, not
  sender identity.
- This is a portfolio prototype, not an audited
  production security product.

## Future Scope

- Adaptive QR density
- Faster optical data transmission
- Complete offline application support
- Extended binary-file testing

## Developer

Asmita Sen
BCA - Artificial Intelligence & Machine Learning
