Pod::Spec.new do |s|
  s.name           = 'ReceiptOcr'
  s.version        = '1.0.0'
  s.summary        = 'Reads the text lines of a receipt photo on the device with Vision.'
  s.description    = s.summary
  s.author         = ''
  s.homepage       = 'https://github.com/germanbustamante/ticketsplit'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # Core/ is plain Vision + ImageIO, also built by ../Package.swift so `swift test` can run it on
  # a Mac; Tests/ only belong to that package.
  s.source_files = 'ReceiptOcrModule.swift', 'Core/**/*.swift'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
