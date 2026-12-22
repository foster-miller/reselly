import { useEffect, useRef, useState } from 'react'
import { cameraErrorMessage, cleanBarcode } from '../lib/barcode'
import { ErrorNotice } from './ui'
import { Modal } from './Modal'

// Camera view that decodes the barcode in the browser (nothing is uploaded). Mounted only while the dialog is open,
// so closing it always stops the camera.
function Scanner({ onDetected }) {
  const videoRef = useRef(null)
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(true)

  useEffect(() => {
    let stopped = false
    let controls = null
    ;(async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera api')
        const { BrowserMultiFormatReader } = await import('@zxing/browser')
        const reader = new BrowserMultiFormatReader()
        controls = await reader.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } } }, videoRef.current, (result) => {
          const code = result && cleanBarcode(result.getText())
          if (code && !stopped) {
            stopped = true
            controls?.stop()
            onDetected(code)
          }
        })
        if (stopped) controls.stop()
        else setStarting(false)
      } catch (err) {
        if (!stopped) {
          setError(cameraErrorMessage(err))
          setStarting(false)
        }
      }
    })()
    return () => {
      stopped = true
      controls?.stop()
    }
  }, [onDetected])

  return (
    <div>
      {error ? (
        <ErrorNotice>{error}</ErrorNotice>
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl bg-black">
            <video ref={videoRef} muted playsInline className="aspect-[4/3] w-full object-cover" aria-label="Camera preview" />
          </div>
          <p role="status" className="mt-3 text-sm text-muted">
            {starting ? 'Starting the camera…' : 'Point the camera at the barcode. It scans on its own.'}
          </p>
        </>
      )}
    </div>
  )
}

export default function BarcodeScanner({ open, onClose, onDetected }) {
  return (
    <Modal open={open} onClose={onClose} title="Scan a barcode">
      <Scanner onDetected={onDetected} />
    </Modal>
  )
}
