# VISTA 2.0

### Optical File Transfer System

VISTA 2.0 is a browser-based file transfer system
that uses animated QR codes to transmit data
between devices through a screen and camera.

## Live Demo

[Launch VISTA 2.0](https://asmitasen208-ctrl.github.io/VISTA2.0/)

## Key Features

- Animated QR-based file transmission
- Real-time camera decoding
- Multi-frame file reconstruction
- Duplicate frame detection
- Adjustable transmission speed
- Live transfer progress tracking
- Fullscreen QR streaming
- Front and rear camera support
- Responsive interface and dark mode
- Client-side file processing

## System Architecture

File Selection
    ↓
Data Chunking and Base64 Encoding
    ↓
Animated QR Generation
    ↓
Camera-Based QR Scanning
    ↓
Frame Collection and Reassembly
    ↓
Original File Reconstruction

## Technology Stack

- HTML5
- CSS3
- JavaScript
- HTML5 QR Code
- Base64 Encoding
- GitHub Pages

Initial prototype developed using Python,
OpenCV and QR code libraries.

## How to Use

1. Open the Sender on a laptop.
2. Select a file.
3. Start the QR stream.
4. Open the Receiver on another device.
5. Scan the animated QR codes.
6. Download the reconstructed file.

## Testing Results

| Test | Result |
|---|---|
| Single-frame TXT transfer | Passed |
| Multi-frame TXT transfer | Passed |
| 1.05 KiB file reconstruction | Passed |
| Transfer with Wi-Fi disabled | Passed |

## Current Limitations

- Initial page and library loading requires internet.
- Transfer speed depends on camera quality,
  QR density and frame interval.
- Larger files require further testing.
- Application-level encryption is not implemented.

## Future Enhancements

- Adaptive QR frame density
- Faster optical transmission
- End-to-end encryption
- File integrity verification
- Complete offline application support

## Developer

Asmita Sen
BCA - Artificial Intelligence & Machine Learning

GitHub: https://github.com/asmitasen208-ctrl
