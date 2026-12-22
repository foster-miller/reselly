// Barcodes are 8 to 14 digits (UPC-E, EAN-8, UPC-A, EAN-13, ITF-14). Anything else is not a barcode.
export function cleanBarcode(text) {
  const digits = String(text ?? '').replace(/[\s-]/g, '')
  return /^\d{8,14}$/.test(digits) ? digits : null
}

// Friendly message for a getUserMedia / camera failure
export function cameraErrorMessage(err) {
  if (!navigator.mediaDevices?.getUserMedia) return 'This browser or connection cannot use the camera. Type the barcode digits instead.'
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera permission was denied. Allow camera access in your browser, or type the barcode digits instead.'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera was found. Type the barcode digits instead.'
    case 'NotReadableError':
      return 'The camera is in use by another app. Close it and try again, or type the barcode digits.'
    default:
      return 'Could not start the camera. Type the barcode digits instead.'
  }
}
