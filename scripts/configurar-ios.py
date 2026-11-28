"""Ajustes do projeto iOS gerado pelo Capacitor (rodar depois de `npx cap add ios`).
Uso: python3 scripts/configurar-ios.py "<Nome exibido>" [--camera]"""
import sys, re, plistlib, pathlib
raiz = pathlib.Path(__file__).resolve().parent.parent
nome = sys.argv[1]; camera = '--camera' in sys.argv
app = raiz / 'ios' / 'App' / 'App'
# Info.plist
p = app / 'Info.plist'; d = plistlib.loads(p.read_bytes())
d['CFBundleDisplayName'] = nome
d['CFBundleDevelopmentRegion'] = 'pt-BR'
d['ITSAppUsesNonExemptEncryption'] = False          # sem criptografia além da do sistema: dispensa a pergunta de exportação a cada envio
d['UIRequiredDeviceCapabilities'] = ['arm64']
d['UISupportedInterfaceOrientations'] = ['UIInterfaceOrientationPortrait']
d['UIStatusBarStyle'] = 'UIStatusBarStyleDefault'
if camera:
    d['NSCameraUsageDescription'] = 'A câmera é usada para gravar os movimentos dos olhos durante o exame. O vídeo fica apenas nesta sessão e não é salvo pelo app.'
    d['NSMicrophoneUsageDescription'] = 'O microfone pode ser acionado pela gravação de vídeo da câmera. O áudio não é usado nem salvo pelo app.'
p.write_bytes(plistlib.dumps(d))
# Manifesto de privacidade: sem rastreamento e sem coleta de dados
(app / 'PrivacyInfo.xcprivacy').write_bytes(plistlib.dumps({
    'NSPrivacyTracking': False, 'NSPrivacyTrackingDomains': [], 'NSPrivacyCollectedDataTypes': [], 'NSPrivacyAccessedAPITypes': []
}))
pbx = raiz / 'ios' / 'App' / 'App.xcodeproj' / 'project.pbxproj'; s = pbx.read_text()
if 'PrivacyInfo.xcprivacy' not in s:
    FR, BF = 'A1B2C3D4E5F60718293A4B5C', 'A1B2C3D4E5F60718293A4B5D'
    s = s.replace('/* Begin PBXBuildFile section */', f'/* Begin PBXBuildFile section */\n\t\t{BF} /* PrivacyInfo.xcprivacy in Resources */ = {{isa = PBXBuildFile; fileRef = {FR} /* PrivacyInfo.xcprivacy */; }};', 1)
    s = s.replace('/* Begin PBXFileReference section */', f'/* Begin PBXFileReference section */\n\t\t{FR} /* PrivacyInfo.xcprivacy */ = {{isa = PBXFileReference; lastKnownFileType = text.xml; path = PrivacyInfo.xcprivacy; sourceTree = "<group>"; }};', 1)
    s = re.sub(r'(\n(\t+)[0-9A-F]{24} /\* config\.xml \*/,)', lambda m: m.group(1) + f'\n{m.group(2)}{FR} /* PrivacyInfo.xcprivacy */,', s, count=1)
    s = re.sub(r'(\n(\t+)[0-9A-F]{24} /\* config\.xml in Resources \*/,)', lambda m: m.group(1) + f'\n{m.group(2)}{BF} /* PrivacyInfo.xcprivacy in Resources */,', s, count=1)
# versões: o número de build é definido pela esteira (TestFlight exige build crescente)
s = s.replace('TARGETED_DEVICE_FAMILY = "1,2";', 'TARGETED_DEVICE_FAMILY = "1,2";')
pbx.write_text(s)
print('Info.plist e PrivacyInfo configurados para', nome, '(câmera)' if camera else '')
