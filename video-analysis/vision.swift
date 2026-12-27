// Local-only helper around Apple's on-device Vision OCR and the system spell checker.
//   vision ocr <image>...          -> JSON [{file, lines:[{text,conf,x,y,w,h}]}]   (0..1, top-left origin)
//   vision spell <lang>  < stdin   -> JSON [{word, guesses}]
import AppKit
import Foundation
import Vision

func emit(_ o: Any) {
  FileHandle.standardOutput.write(try! JSONSerialization.data(withJSONObject: o))
}
let args = CommandLine.arguments
guard args.count > 1 else { FileHandle.standardError.write("usage: vision ocr|spell\n".data(using: .utf8)!); exit(2) }

if args[1] == "ocr" {
  var files = Array(args.dropFirst(2))
  if files == ["-"] { files = []; while let l = readLine() { files.append(l) } }
  var out = [[String: Any]](repeating: [:], count: files.count)
  let lock = NSLock()
  DispatchQueue.concurrentPerform(iterations: files.count) { i in
    autoreleasepool {
      var lines: [[String: Any]] = []
      let req = VNRecognizeTextRequest()
      req.recognitionLevel = .accurate
      req.usesLanguageCorrection = false
      let h = VNImageRequestHandler(url: URL(fileURLWithPath: files[i]))
      try? h.perform([req])
      for r in req.results ?? [] {
        guard let c = r.topCandidates(1).first else { continue }
        let b = r.boundingBox
        lines.append(["text": c.string, "conf": Double(c.confidence), "x": b.minX, "y": 1 - b.maxY, "w": b.width, "h": b.height])
      }
      lock.lock(); out[i] = ["file": files[i], "lines": lines]; lock.unlock()
    }
  }
  emit(out)
} else if args[1] == "spell" {
  let lang = args.count > 2 ? args[2] : "en"
  let text = String(data: FileHandle.standardInput.readDataToEndOfFile(), encoding: .utf8) ?? ""
  let sc = NSSpellChecker.shared
  var out: [[String: Any]] = []
  var pos = 0
  let ns = text as NSString
  while pos < ns.length {
    let r = sc.checkSpelling(of: text, startingAt: pos, language: lang, wrap: false, inSpellDocumentWithTag: 0, wordCount: nil)
    if r.length == 0 || r.location == NSNotFound { break }
    out.append(["word": ns.substring(with: r), "guesses": Array((sc.guesses(forWordRange: r, in: text, language: lang, inSpellDocumentWithTag: 0) ?? []).prefix(3))])
    pos = r.location + r.length
  }
  emit(out)
}
