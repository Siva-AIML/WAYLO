import type { FutureIndianLanguage, SupportedLanguage } from '../types/transit.ts';

export const EXTENSIBLE_INDIAN_LANGUAGES: {
  code: SupportedLanguage | FutureIndianLanguage;
  nativeLabel: string;
  englishLabel: string;
  speechLocale: string;
  status: 'active' | 'architecture_ready';
}[] = [
  { code: 'en', nativeLabel: 'English (India)', englishLabel: 'English', speechLocale: 'en-IN', status: 'active' },
  { code: 'ta', nativeLabel: 'தமிழ்', englishLabel: 'Tamil', speechLocale: 'ta-IN', status: 'active' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi', speechLocale: 'hi-IN', status: 'architecture_ready' },
  { code: 'te', nativeLabel: 'తెలుగు', englishLabel: 'Telugu', speechLocale: 'te-IN', status: 'architecture_ready' },
  { code: 'kn', nativeLabel: 'ಕನ್ನಡ', englishLabel: 'Kannada', speechLocale: 'kn-IN', status: 'architecture_ready' },
  { code: 'ml', nativeLabel: 'മലയാളം', englishLabel: 'Malayalam', speechLocale: 'ml-IN', status: 'architecture_ready' },
];

export interface TranslationBundle {
  appName: string;
  tagline: string;
  navHome: string;
  navTrack: string;
  navSaved: string;
  navReports: string;
  navSettings: string;
  onboardingTitle: string;
  onboardingSubtitle: string;
  chooseLanguage: string;
  permissionsNote: string;
  continueToApp: string;
  speakDestination: string;
  listeningPrompt: string;
  stopListening: string;
  typeDestinationPlaceholder: string;
  searchButton: string;
  popularStops: string;
  recentSearchesTitle: string;
  recentSearchesOfflineHint: string;
  clearRecentSearches: string;
  demoDisclaimer: string;
  matchingRoutesHeading: string;
  noRoutesFound: string;
  multiRouteWarningTitle: string;
  multiRouteWarningBody: string;
  confirmRouteCta: string;
  saveOffline: string;
  savedOffline: string;
  boardingStop: string;
  destinationStop: string;
  intermediateStops: string;
  estDurationDemo: string;
  sortByLabel: string;
  sortRecommended: string;
  sortFastest: string;
  sortFewestTransfers: string;
  historicalTravelTimeLabel: string;
  directNoTransferLabel: string;
  transfersCountLabel: (count: number) => string;
  tempStopShiftTitle: string;
  verifiedAuthorityLabel: string;
  unverifiedReportLabel: string;
  walkingDirections: string;
  activeJourney: string;
  noActiveJourney: string;
  selectRoutePrompt: string;
  distanceRemaining: string;
  nextStop: string;
  etaLabel: string;
  etaUnavailable: string;
  gpsActive: string;
  gpsSignalLost: string;
  gpsPermissionDenied: string;
  offlineBanner: string;
  fieldTestTitle: string;
  simNormal: string;
  simSlowTraffic: string;
  simWrongBus: string;
  simGpsLoss: string;
  simLiveGps: string;
  delayEstimationLabel: string;
  jumpNearStop: string;
  approachingStopTitle: string;
  finalStopAlertTitle: string;
  repeatAlertWarning: string;
  acknowledgeAlert: string;
  iGotDown: string;
  replayVoice: string;
  journeySummaryTitle: string;
  totalDistanceLabel: string;
  journeyDurationLabel: string;
  rideReportHeading: string;
  summaryDoneCta: string;
  summaryFeedbackCta: string;
  crowdednessQuestion: string;
  crowdednessHint: string;
  crowdednessLow: string;
  crowdednessMedium: string;
  crowdednessHigh: string;
  crowdednessLowDesc: string;
  crowdednessMediumDesc: string;
  crowdednessHighDesc: string;
  crowdednessSaved: string;
  crowdednessRouteLabel: string;
  crowdednessNoReports: string;
  authorityAlertStrike: string;
  authorityAlertRoadBlock: string;
  authorityAlertMajorDelay: string;
  authorityAlertServiceNotice: string;
  authorityAlertAffectedRoutes: string;
  authorityAlertDismiss: string;
  wakeMeUpTitle: string;
  wakeMeUpDesc: string;
  wakeMeUpLiveLabel: string;
  wakeMeUpActiveTitle: string;
  wakeMeUpSilentBypassNote: string;
  wakeMeUpStopAlarm: string;
  wakeMeUpTestStart: string;
  wakeMeUpTestStop: string;
  muteVoiceSessionLabel: string;
  muteVoiceSessionActiveDesc: string;
  muteVoiceSessionIdleDesc: string;
  quickAccessibilityLabel: string;
  quickAccessibilityTitle: string;
  highContrastLabel: string;
  highContrastDesc: string;
  increaseFontLabel: string;
  increaseFontDesc: string;
  screenReaderAssistLabel: string;
  screenReaderAssistDesc: string;
  wrongBusTitle: string;
  wrongBusBody: string;
  notConfirmedDiversion: string;
  dismissWarning: string;
  switchRoute: string;
  savedRoutesTitle: string;
  savedRoutesEmpty: string;
  startOfflineTracking: string;
  reportsTitle: string;
  riderReportTab: string;
  authorityAdminTab: string;
  submitReport: string;
  settingsTitle: string;
  voiceGuidance: string;
  voiceVolume: string;
  vibrationAlerts: string;
  alertThresholds: string;
  appearance: string;
  darkMode: string;
  lightMode: string;
  nightModeScheduleTitle: string;
  nightModeScheduleDesc: string;
  batterySaverTitle: string;
  batterySaverDesc: string;
  batterySaverActiveBanner: string;
  farePerKmTitle: string;
  farePerKmDesc: string;
  farePerKmUnit: string;
  estimatedFareLabel: string;
  fareSamplePreview: (km: number, fare: number, rate: number) => string;
  languageRoadmap: string;
  voiceConfirmRoute: (bus: string, dest: string) => string;
  voiceAlertEarly: (dist: number, stop: string) => string;
  voiceAlertApproaching: (dist: number, stop: string) => string;
  voiceAlertFinal: (stop: string) => string;
  voiceWrongBus: (bus: string) => string;
  voiceGotDown: (stop: string) => string;
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationBundle> = {
  en: {
    appName: 'Smart Stop Guardian',
    tagline: 'Voice-first bus travel assistant for Indian commuters',
    navHome: 'Search',
    navTrack: 'Track',
    navSaved: 'Saved',
    navReports: 'Updates',
    navSettings: 'Settings',
    onboardingTitle: 'Never miss your bus stop again.',
    onboardingSubtitle:
      'Speak your destination in Tamil or English, confirm the exact bus route, and get spoken + vibration alerts before you arrive.',
    chooseLanguage: 'Choose your primary language',
    permissionsNote:
      'Microphone and GPS location are requested only when you tap Speak or Start Tracking.',
    continueToApp: 'Start Using Guardian',
    speakDestination: 'Tap to Speak Destination',
    listeningPrompt: 'Listening… Say e.g. "T. Nagar", "Adyar", or "Tambaram"',
    stopListening: 'Stop Listening',
    typeDestinationPlaceholder: 'Or type stop name (e.g. T. Nagar, Adyar, Koyambedu)',
    searchButton: 'Find Buses',
    popularStops: 'Quick Demo Destinations',
    recentSearchesTitle: 'Recent Destinations (Offline Cache)',
    recentSearchesOfflineHint: 'Stored in IndexedDB for instant offline selection',
    clearRecentSearches: 'Clear',
    demoDisclaimer:
      'Demonstration routes only (Chennai MTC sample). Live official bus positions are not connected.',
    matchingRoutesHeading: 'Select & confirm your exact bus',
    noRoutesFound: 'No matching demonstration stop found. Try T. Nagar, Adyar, Koyambedu, or Tambaram.',
    multiRouteWarningTitle: 'Multiple distinct routes reach this destination',
    multiRouteWarningBody:
      'Check the boarding stop and intermediate corridor before confirming. Two buses with the same destination follow different roads.',
    confirmRouteCta: 'Confirm Bus & Start Tracking',
    saveOffline: 'Save Offline',
    savedOffline: 'Saved Offline',
    boardingStop: 'Boarding Stop',
    destinationStop: 'Destination Stop',
    intermediateStops: 'Route Stops',
    estDurationDemo: 'Typical demo duration',
    sortByLabel: 'Sort by',
    sortRecommended: 'Recommended',
    sortFastest: 'Fastest (Historical Time)',
    sortFewestTransfers: 'Fewest Transfers',
    historicalTravelTimeLabel: 'hist. avg',
    directNoTransferLabel: 'Direct · 0 transfers',
    transfersCountLabel: (count) =>
      count === 1 ? '1 transfer' : `${count} transfers`,
    tempStopShiftTitle: 'Temporary Bus Stop Relocation',
    verifiedAuthorityLabel: 'Verified Authority Update',
    unverifiedReportLabel: 'Unverified Rider Report',
    walkingDirections: 'Walking Directions',
    activeJourney: 'Active Journey',
    noActiveJourney: 'No active bus journey',
    selectRoutePrompt: 'Search a destination and confirm your bus route to begin GPS stop monitoring.',
    distanceRemaining: 'Distance to Stop',
    nextStop: 'Next Stop',
    etaLabel: 'Estimated Arrival',
    etaUnavailable: 'ETA unavailable — waiting for steady GPS speed',
    gpsActive: 'GPS Tracking Active',
    gpsSignalLost: 'GPS Signal Lost — Holding last known position',
    gpsPermissionDenied: 'GPS Permission Denied — Enable location or use Field Simulator',
    offlineBanner: 'Offline Mode — Using locally cached stops & GPS. Live map tiles unavailable.',
    fieldTestTitle: 'Field Test & Scenario Simulator',
    simNormal: 'Simulate Ride',
    simSlowTraffic: 'Test Slow Traffic',
    simWrongBus: 'Test Wrong Bus',
    simGpsLoss: 'Test GPS Drop',
    simLiveGps: 'Use Phone GPS',
    delayEstimationLabel: 'Live Delay Check',
    jumpNearStop: 'Test Alert Zone',
    approachingStopTitle: 'Approaching Your Stop',
    finalStopAlertTitle: 'Prepare to Get Down Now',
    repeatAlertWarning: 'Unacknowledged final alert — repeating voice & vibration',
    acknowledgeAlert: 'I Heard This Alert',
    iGotDown: 'I Got Down',
    replayVoice: 'Replay Voice',
    journeySummaryTitle: 'Journey Summary',
    totalDistanceLabel: 'Distance Traveled',
    journeyDurationLabel: 'Journey Duration',
    rideReportHeading: 'Deviations & Delays Report',
    summaryDoneCta: 'Done — Back to Search',
    summaryFeedbackCta: 'Report Ride Feedback',
    crowdednessQuestion: 'How crowded was the bus?',
    crowdednessHint: 'Tap once to help future commuters pick a comfortable route.',
    crowdednessLow: 'Low',
    crowdednessMedium: 'Medium',
    crowdednessHigh: 'High',
    crowdednessLowDesc: 'Seats available',
    crowdednessMediumDesc: 'Standing room',
    crowdednessHighDesc: 'Very crowded',
    crowdednessSaved: 'Crowdedness reported — thank you!',
    crowdednessRouteLabel: 'Bus Crowdedness',
    crowdednessNoReports: 'No crowdedness reports yet',
    authorityAlertStrike: 'Transit Strike Alert',
    authorityAlertRoadBlock: 'Road Block Alert',
    authorityAlertMajorDelay: 'Major Delay Alert',
    authorityAlertServiceNotice: 'Official Notice',
    authorityAlertAffectedRoutes: 'Affected routes',
    authorityAlertDismiss: 'Dismiss alert',
    wakeMeUpTitle: 'Wake Me Up Alarm (Final 200m)',
    wakeMeUpDesc:
      'Plays a persistent, escalating alarm on the media audio channel to wake you even when your phone ringer is in silent mode.',
    wakeMeUpLiveLabel: 'Wake Me Up (200m Alarm)',
    wakeMeUpActiveTitle: 'Wake Me Up Alarm Sounding',
    wakeMeUpSilentBypassNote: 'Using media channel to bypass ringer silent mode',
    wakeMeUpStopAlarm: 'Stop Alarm & Acknowledge',
    wakeMeUpTestStart: 'Test Escalating Alarm',
    wakeMeUpTestStop: 'Stop Test Alarm',
    muteVoiceSessionLabel: 'Mute Voice Alerts (This Ride)',
    muteVoiceSessionActiveDesc: 'Spoken guidance muted for this session · Vibration alerts active',
    muteVoiceSessionIdleDesc: 'Temporarily silence spoken guidance while keeping vibration on',
    quickAccessibilityLabel: 'Quick Accessibility',
    quickAccessibilityTitle: 'Quick Accessibility',
    highContrastLabel: 'High Contrast Mode',
    highContrastDesc: 'Stronger borders, pure contrast, and vivid focus outlines',
    increaseFontLabel: 'Increase Font Size',
    increaseFontDesc: 'Enlarge text and controls across all screens',
    screenReaderAssistLabel: 'Screen Reader Assist',
    screenReaderAssistDesc: 'Spoken navigation cues and enhanced ARIA announcements',
    wrongBusTitle: 'Possible Wrong Bus or Route Deviation',
    wrongBusBody:
      'Multiple consecutive GPS readings show movement away from your selected corridor.',
    notConfirmedDiversion:
      'Unconfirmed deviation — this may be a temporary traffic diversion or a wrong bus. Check with the conductor.',
    dismissWarning: 'Stay on This Route',
    switchRoute: 'Change Bus / Route',
    savedRoutesTitle: 'Saved Offline Routes',
    savedRoutesEmpty: 'No routes saved offline yet. Save any bus route to track without internet.',
    startOfflineTracking: 'Track Offline',
    reportsTitle: 'Diversions & Authority Stop Updates',
    riderReportTab: 'Report Diversion',
    authorityAdminTab: 'Authority Stop Admin',
    submitReport: 'Submit Rider Report',
    settingsTitle: 'Guardian Settings',
    voiceGuidance: 'Spoken Voice Alerts',
    voiceVolume: 'Alert Volume',
    vibrationAlerts: 'Haptic Vibration Alerts',
    alertThresholds: 'Alert Distances Before Stop',
    appearance: 'Display Contrast Theme',
    darkMode: 'Midnight Dark',
    lightMode: 'Daylight Light',
    nightModeScheduleTitle: 'Auto Night Mode (Sunset–Sunrise)',
    nightModeScheduleDesc:
      'Automatically enables dark theme between your local sunset and sunrise using Geolocation.',
    batterySaverTitle: 'Battery Saver Mode',
    batterySaverDesc:
      'Reduces GPS polling frequency (15s cruise / 5s near stop) and disables animations & blur effects for multi-hour commutes.',
    batterySaverActiveBanner:
      'Battery Saver ON — Reduced GPS polling & background animations disabled',
    farePerKmTitle: 'Ticket Fare Rate (per km)',
    farePerKmDesc:
      'Set your local bus fare rate per kilometer to estimate ticket prices between boarding and destination stops.',
    farePerKmUnit: '₹ / km',
    estimatedFareLabel: 'Est. Ticket Fare',
    fareSamplePreview: (km, fare, rate) =>
      `Example: ${km.toFixed(0)} km trip @ ₹${rate.toFixed(2)}/km ≈ ₹${fare}`,
    languageRoadmap: 'Indian Language Support',
    voiceConfirmRoute: (bus, dest) =>
      `Tracking started for bus ${bus} to ${dest}. We will alert you before your stop.`,
    voiceAlertEarly: (dist, stop) =>
      `Attention. You are about ${dist} meters from ${stop}.`,
    voiceAlertApproaching: (dist, stop) =>
      `Get ready. ${stop} is ${dist} meters ahead.`,
    voiceAlertFinal: (stop) =>
      `Final alert! ${stop} is just ahead. Prepare to get down now and tap I Got Down.`,
    voiceWrongBus: (bus) =>
      `Warning! Your movement does not match bus ${bus} route corridor. Please check with the conductor if this bus is diverted or going a different way.`,
    voiceGotDown: (stop) =>
      `Journey completed at ${stop}. Stay safe.`,
  },
  ta: {
    appName: 'ஸ்மார்ட் ஸ்டாப் கார்டியன்',
    tagline: 'இந்தியப் பயணிகளுக்கான குரல் வழிப் பேருந்து உதவியாளர்',
    navHome: 'தேடு',
    navTrack: 'பயணம்',
    navSaved: 'சேமிப்பு',
    navReports: 'தகவல்',
    navSettings: 'அமைப்பு',
    onboardingTitle: 'உங்கள் பேருந்து நிறுத்தத்தை இனி தவறவிடாதீர்கள்.',
    onboardingSubtitle:
      'தமிழ் அல்லது ஆங்கிலத்தில் செல்ல வேண்டிய இடத்தைச் சொல்லுங்கள். சரியான பேருந்தை உறுதிப்படுத்தி, நிறுத்தத்திற்கு முன் குரல் மற்றும் அதிர்வு எச்சரிக்கை பெறுங்கள்.',
    chooseLanguage: 'முதன்மை மொழியைத் தேர்ந்தெடுக்கவும்',
    permissionsNote:
      'மைக்ரோஃபோன் மற்றும் GPS அனுமதி நீங்கள் பேசும்போது அல்லது பயணத்தைத் தொடங்கும்போது மட்டுமே கேட்கப்படும்.',
    continueToApp: 'பயன்படுத்தத் தொடங்கு',
    speakDestination: 'பேச தட்டவும் (இடம்)',
    listeningPrompt: 'கேட்கிறது… எ.கா. "தி. நகர்", "அடையாறு", "தாம்பரம்"',
    stopListening: 'நிறுத்து',
    typeDestinationPlaceholder: 'அல்லது இடத்தின் பெயரைத் தட்டச்சு செய்யவும்',
    searchButton: 'பேருந்து தேடு',
    popularStops: 'மாதிரி நிறுத்தங்கள்',
    recentSearchesTitle: 'சமீபத்திய தேடல்கள் (ஆஃப்லைன் சேமிப்பு)',
    recentSearchesOfflineHint: 'இணையம் இல்லாதபோதும் தேர்வு செய்ய IndexedDB-இல் சேமிக்கப்பட்டது',
    clearRecentSearches: 'அழி',
    demoDisclaimer:
      'மாதிரி தரவு மட்டுமே (சென்னை மாதிரி வழித்தடங்கள்). நேரடி அரசு பேருந்து GPS இணைக்கப்படவில்லை.',
    matchingRoutesHeading: 'சரியான பேருந்து வழித்தடத்தை உறுதிப்படுத்தவும்',
    noRoutesFound: 'பொருத்தமான நிறுத்தம் இல்லை. தி. நகர், அடையாறு, கோயம்பேடு அல்லது தாம்பரம் முயற்சிக்கவும்.',
    multiRouteWarningTitle: 'ஒரே இடத்திற்கு வெவ்வேறு வழித்தடப் பேருந்துகள் உள்ளன',
    multiRouteWarningBody:
      'ஏறும் இடம் மற்றும் இடைநிறுத்தங்களைச் சரிபார்த்து உறுதிப்படுத்தவும்.',
    confirmRouteCta: 'பேருந்தை உறுதி செய்து தொடங்கு',
    saveOffline: 'ஆஃப்லைனில் சேமி',
    savedOffline: 'சேமிக்கப்பட்டது',
    boardingStop: 'ஏறும் நிறுத்தம்',
    destinationStop: 'இறங்கும் நிறுத்தம்',
    intermediateStops: 'வழித்தட நிறுத்தங்கள்',
    estDurationDemo: 'மாதிரி பயண நேரம்',
    sortByLabel: 'வரிசைப்படுத்து',
    sortRecommended: 'பரிந்துரைக்கப்பட்டது',
    sortFastest: 'விரைவானது (வரலாற்று நேரம்)',
    sortFewestTransfers: 'குறைந்த மாற்றங்கள்',
    historicalTravelTimeLabel: 'வரலாற்று சராசரி',
    directNoTransferLabel: 'நேரடி · 0 மாற்றம்',
    transfersCountLabel: (count) =>
      count === 1 ? '1 மாற்றம்' : `${count} மாற்றங்கள்`,
    tempStopShiftTitle: 'தற்காலிக பேருந்து நிறுத்த மாற்றம்',
    verifiedAuthorityLabel: 'அதிகாரப்பூர்வ அறிவிப்பு',
    unverifiedReportLabel: 'பயணி தகவல் (உறுதிப்படுத்தப்படாதது)',
    walkingDirections: 'நடந்து செல்லும் வழி',
    activeJourney: 'நடப்புப் பயணம்',
    noActiveJourney: 'தற்போது பயணம் எதுவும் இல்லை',
    selectRoutePrompt: 'பயணத்தைக் கண்காணிக்க முதலில் நிறுத்தத்தைத் தேடி பேருந்தை உறுதி செய்யவும்.',
    distanceRemaining: 'மீதமுள்ள தூரம்',
    nextStop: 'அடுத்த நிறுத்தம்',
    etaLabel: 'வரும் நேரம்',
    etaUnavailable: 'நேரம் கணிக்க முடியவில்லை — GPS வேகம் காத்திருக்கிறது',
    gpsActive: 'GPS கண்காணிப்பு செயலில் உள்ளது',
    gpsSignalLost: 'GPS சிக்னல் துண்டிக்கப்பட்டது — கடைசி இடத்தைக் காட்டுகிறது',
    gpsPermissionDenied: 'GPS அனுமதி மறுக்கப்பட்டது — சிமுலேட்டரைப் பயன்படுத்தவும்',
    offlineBanner: 'ஆஃப்லைன் நிலை — சேமிக்கப்பட்ட நிறுத்தங்கள் மற்றும் GPS மட்டும் இயங்கும்.',
    fieldTestTitle: 'சோதனை மற்றும் சிமுலேட்டர்',
    simNormal: 'பயணம் சோதனை',
    simSlowTraffic: 'மெதுவான போக்குவரத்து',
    simWrongBus: 'தவறான பேருந்து',
    simGpsLoss: 'GPS இழப்பு',
    simLiveGps: 'நேரடி GPS',
    delayEstimationLabel: 'நேரடி தாமதக் கணிப்பு',
    jumpNearStop: 'அலர்ட் சோதனை',
    approachingStopTitle: 'உங்கள் நிறுத்தம் நெருங்குகிறது',
    finalStopAlertTitle: 'இப்போது இறங்கத் தயாராகுங்கள்',
    repeatAlertWarning: 'உறுதிப்படுத்தாத இறுதி எச்சரிக்கை — மீண்டும் ஒலிக்கிறது',
    acknowledgeAlert: 'நான் கேட்டேன்',
    iGotDown: 'நான் இறங்கிவிட்டேன்',
    replayVoice: 'மீண்டும் கேள்',
    journeySummaryTitle: 'பயணச் சுருக்கம்',
    totalDistanceLabel: 'கடந்த தூரம்',
    journeyDurationLabel: 'பயண நேரம்',
    rideReportHeading: 'வழிமாற்றம் மற்றும் தாமத அறிக்கை',
    summaryDoneCta: 'முடிந்தது — தேடலுக்குச் செல்',
    summaryFeedbackCta: 'பயணக் கருத்தைப் பதிவு செய்',
    crowdednessQuestion: 'பேருந்தில் கூட்டம் எப்படி இருந்தது?',
    crowdednessHint: 'அடுத்த பயணிகளுக்கு உதவ கூட்ட நிலையைத் தேர்ந்தெடுக்கவும்.',
    crowdednessLow: 'குறைவு',
    crowdednessMedium: 'மிதமானது',
    crowdednessHigh: 'அதிகம்',
    crowdednessLowDesc: 'இருக்கைகள் உள்ளன',
    crowdednessMediumDesc: 'நிற்க இடமுண்டு',
    crowdednessHighDesc: 'மிக நெரிசல்',
    crowdednessSaved: 'கூட்ட நிலை பதிவானது — நன்றி!',
    crowdednessRouteLabel: 'பேருந்து கூட்டம்',
    crowdednessNoReports: 'இன்னும் கூட்ட அறிக்கை இல்லை',
    authorityAlertStrike: 'போக்குவரத்து வேலைநிறுத்த எச்சரிக்கை',
    authorityAlertRoadBlock: 'சாலைத் தடை எச்சரிக்கை',
    authorityAlertMajorDelay: 'பெரும் தாமத எச்சரிக்கை',
    authorityAlertServiceNotice: 'அதிகாரப்பூர்வ அறிவிப்பு',
    authorityAlertAffectedRoutes: 'பாதிக்கப்பட்ட பேருந்துகள்',
    authorityAlertDismiss: 'அறிவிப்பை மூடு',
    wakeMeUpTitle: 'எழுப்புதல் அலாரம் (இறுதி 200 மீ)',
    wakeMeUpDesc:
      'தொலைபேசி சைலண்ட் நிலையில் இருந்தாலும், இறுதி 200 மீட்டர் மண்டலத்தில் மீடியா ஒலி வழியாக தொடர்ந்து அதிகரிக்கும் அலாரத்தை இயக்கும்.',
    wakeMeUpLiveLabel: 'எழுப்புதல் அலாரம் (200மீ)',
    wakeMeUpActiveTitle: 'எழுப்புதல் அலாரம் ஒலிக்கிறது',
    wakeMeUpSilentBypassNote: 'மீடியா ஒலி வழியாக சைலண்ட் நிலையைத் தாண்டி ஒலிக்கிறது',
    wakeMeUpStopAlarm: 'அலாரத்தை நிறுத்து',
    wakeMeUpTestStart: 'அலாரம் சோதனை',
    wakeMeUpTestStop: 'சோதனையை நிறுத்து',
    muteVoiceSessionLabel: 'குரல் எச்சரிக்கை நிறுத்தம் (இந்தப் பயணம்)',
    muteVoiceSessionActiveDesc: 'இந்தப் பயணத்தில் குரல் நிறுத்தப்பட்டது · அதிர்வு எச்சரிக்கை தொடரும்',
    muteVoiceSessionIdleDesc: 'அதிர்வு எச்சரிக்கையுடன் இந்தப் பயணத்திற்கு மட்டும் குரலை நிறுத்தும்',
    quickAccessibilityLabel: 'விரைவு அணுகல்தன்மை',
    quickAccessibilityTitle: 'விரைவு அணுகல்தன்மை',
    highContrastLabel: 'உயர் மாறுபாடு நிலை',
    highContrastDesc: 'தெளிவான எல்லைக் கோடுகள் மற்றும் உயர் பார்வை மாறுபாடு',
    increaseFontLabel: 'எழுத்து அளவை பெரிதாக்கு',
    increaseFontDesc: 'அனைத்துத் திரைகளிலும் எழுத்து மற்றும் பொத்தான்களைப் பெரிதாக்கும்',
    screenReaderAssistLabel: 'ஸ்கிரீன் ரீடர் உதவி',
    screenReaderAssistDesc: 'திரை மாற்றங்களுக்கான குரல் மற்றும் ARIA அறிவிப்புகள்',
    wrongBusTitle: 'தவறான பேருந்து அல்லது வழிமாற்றம்',
    wrongBusBody: 'தொடர்ச்சியான GPS அளவீடுகள் தேர்ந்தெடுத்த வழித்தடத்திலிருந்து விலகியுள்ளதைக் காட்டுகின்றன.',
    notConfirmedDiversion:
      'உறுதிப்படுத்தப்படாத மாற்றம் — இது தற்காலிக போக்குவரத்து மாற்றமாகவோ தவறான பேருந்தாகவோ இருக்கலாம். நடத்துனரிடம் கேளுங்கள்.',
    dismissWarning: 'இதே வழியில் தொடர்',
    switchRoute: 'பேருந்தை மாற்று',
    savedRoutesTitle: 'ஆஃப்லைனில் சேமித்த வழிகள்',
    savedRoutesEmpty: 'சேமிக்கப்பட்ட வழிகள் இல்லை. இணையம் இல்லாமல் பயணிக்க வழிகளைச் சேமிக்கவும்.',
    startOfflineTracking: 'ஆஃப்லைனில் தொடங்கு',
    reportsTitle: 'வழிமாற்றம் மற்றும் நிறுத்த மாற்றங்கள்',
    riderReportTab: 'வழிமாற்றம் புகார்',
    authorityAdminTab: 'அதிகாரி நிர்வாகம்',
    submitReport: 'தகவலை அனுப்பு',
    settingsTitle: 'அமைப்புகள்',
    voiceGuidance: 'குரல் எச்சரிக்கை',
    voiceVolume: 'ஒலி அளவு',
    vibrationAlerts: 'அதிர்வு எச்சரிக்கை',
    alertThresholds: 'நிறுத்த எச்சரிக்கை தூரம்',
    appearance: 'திரை வண்ணம்',
    darkMode: 'இரவு கருப்பு',
    lightMode: 'பகல் வெளிச்சம்',
    nightModeScheduleTitle: 'தானியங்கி இரவு நிலை (சூரிய மறைவு–உதயம்)',
    nightModeScheduleDesc:
      'உங்கள் இருப்பிடத்தின் சூரிய மறைவு முதல் உதயம் வரை தானாக இரவு கருப்புத் திரையை இயக்கும்.',
    batterySaverTitle: 'பேட்டரி சேமிப்பு நிலை',
    batterySaverDesc:
      'நீண்ட பயணங்களில் GPS அதிர்வெண்ணைக் குறைத்து (15 வினாடி / நிறுத்தம் அருகில் 5 வினாடி) திரை அசைவுகளை நிறுத்தும்.',
    batterySaverActiveBanner:
      'பேட்டரி சேமிப்பு செயல் — குறைந்த GPS அதிர்வெண் & அசைவுகள் நிறுத்தப்பட்டன',
    farePerKmTitle: 'டிக்கெட் கட்டண விகிதம் (கி.மீ ஒன்றுக்கு)',
    farePerKmDesc:
      'ஏறும் மற்றும் இறங்கும் நிறுத்தங்களுக்கு இடையிலான உத்தேச டிக்கெட் கட்டணத்தைக் கணக்கிட கி.மீ விகிதத்தை அமைக்கவும்.',
    farePerKmUnit: '₹ / கி.மீ',
    estimatedFareLabel: 'உத்தேச டிக்கெட் கட்டணம்',
    fareSamplePreview: (km, fare, rate) =>
      `உதாரணம்: ${km.toFixed(0)} கி.மீ பயணம் @ ₹${rate.toFixed(2)}/கி.மீ ≈ ₹${fare}`,
    languageRoadmap: 'இந்திய மொழிகள் ஆதரவு',
    voiceConfirmRoute: (bus, dest) =>
      `${bus} பேருந்து ${dest} நோக்கி கண்காணிப்பு தொடங்கியது. நிறுத்தத்திற்கு முன் எச்சரிக்கை வழங்கப்படும்.`,
    voiceAlertEarly: (dist, stop) =>
      `கவனம். ${stop} நிறுத்தம் சுமார் ${dist} மீட்டர் தூரத்தில் உள்ளது.`,
    voiceAlertApproaching: (dist, stop) =>
      `தயாராகுங்கள். ${stop} நிறுத்தம் இன்னும் ${dist} மீட்டரில் உள்ளது.`,
    voiceAlertFinal: (stop) =>
      `இறுதி எச்சரிக்கை! ${stop} நிறுத்தம் வந்துவிட்டது. இப்போது இறங்கத் தயாராகுங்கள்.`,
    voiceWrongBus: (bus) =>
      `எச்சரிக்கை! நீங்கள் பயணிக்கும் வழி ${bus} பேருந்து வழித்தடத்துடன் பொருந்தவில்லை. நடத்துனரிடம் சரிபார்க்கவும்.`,
    voiceGotDown: (stop) =>
      `${stop} நிறுத்தத்தில் பயணம் முடிந்தது. பாதுகாப்பாகச் செல்லுங்கள்.`,
  },
};
