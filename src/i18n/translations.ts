import type { SupportedLanguage } from '../types/transit.ts';

export const EXTENSIBLE_INDIAN_LANGUAGES: {
  code: SupportedLanguage;
  nativeLabel: string;
  englishLabel: string;
  speechLocale: string;
  status: 'active' | 'architecture_ready';
}[] = [
  { code: 'en', nativeLabel: 'English (India)', englishLabel: 'English', speechLocale: 'en-IN', status: 'active' },
  { code: 'ta', nativeLabel: 'தமிழ்', englishLabel: 'Tamil', speechLocale: 'ta-IN', status: 'active' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi', speechLocale: 'hi-IN', status: 'active' },
  { code: 'te', nativeLabel: 'తెలుగు', englishLabel: 'Telugu', speechLocale: 'te-IN', status: 'active' },
  { code: 'kn', nativeLabel: 'ಕನ್ನಡ', englishLabel: 'Kannada', speechLocale: 'kn-IN', status: 'active' },
  { code: 'ml', nativeLabel: 'മലയാളം', englishLabel: 'Malayalam', speechLocale: 'ml-IN', status: 'active' },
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
  optimalBoardingTitle: string;
  optimalBoardingAvoidPeak: string;
  optimalBoardingNoData: string;
  commuterDashboardTitle: string;
  totalKmThisMonthLabel: string;
  tripsThisMonthLabel: string;
  topRouteLabel: string;
  routeFrequencyTab: string;
  dailyDistanceTab: string;
  commuterDashboardEmpty: string;
  loadSampleCommuteBtn: string;
  clearSampleCommuteBtn: string;
  sampleCommuteNotice: string;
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
  voiceTestSample: string;
  voiceConfirmRoute: (bus: string, dest: string) => string;
  voiceAlertEarly: (dist: number, stop: string) => string;
  voiceAlertApproaching: (dist: number, stop: string) => string;
  voiceAlertFinal: (stop: string) => string;
  voiceWrongBus: (bus: string) => string;
  voiceGotDown: (stop: string) => string;
}

const EN_BUNDLE: TranslationBundle = {
    appName: 'WAYLO',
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
    continueToApp: 'Start Using WAYLO',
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
    optimalBoardingTitle: 'Optimal Boarding Time',
    optimalBoardingAvoidPeak: 'Avoid peak congestion',
    optimalBoardingNoData:
      'Not enough historical crowdedness reports yet — report crowd levels after rides to unlock departure insights.',
    commuterDashboardTitle: 'Commuter Dashboard',
    totalKmThisMonthLabel: 'Total Distance This Month',
    tripsThisMonthLabel: 'Trips This Month',
    topRouteLabel: 'Top Route',
    routeFrequencyTab: 'Route Frequency',
    dailyDistanceTab: 'Daily Distance',
    commuterDashboardEmpty:
      'Complete a bus ride and tap I Got Down to track your monthly distance and route frequency trends.',
    loadSampleCommuteBtn: 'Preview Sample Month',
    clearSampleCommuteBtn: 'Clear Sample',
    sampleCommuteNotice: 'Showing sample demo commute trends (your real rides remain separate).',
    reportsTitle: 'Diversions & Authority Stop Updates',
    riderReportTab: 'Report Diversion',
    authorityAdminTab: 'Authority Stop Admin',
    submitReport: 'Submit Rider Report',
    settingsTitle: 'WAYLO Settings',
    voiceGuidance: 'Spoken Voice Alerts',
    voiceVolume: 'Alert Volume',
    vibrationAlerts: 'Haptic Vibration Alerts',
    alertThresholds: 'Alert Distances Before Stop',
    appearance: 'Display Contrast Theme',
    darkMode: 'Jet Black',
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
    voiceTestSample: 'Hi! I am WAYLO, your bus travel companion. I will alert you clearly before your stop.',
    voiceConfirmRoute: (bus, dest) =>
      `Tracking started for bus ${bus} to ${dest}. I will alert you before your stop.`,
    voiceAlertEarly: (dist, stop) =>
      `Heads up. You are about ${dist} meters away from ${stop}.`,
    voiceAlertApproaching: (dist, stop) =>
      `Get ready. ${stop} is ${dist} meters ahead.`,
    voiceAlertFinal: (stop) =>
      `Final alert! ${stop} is just ahead. Please get ready to step down and tap I Got Down.`,
    voiceWrongBus: (bus) =>
      `Heads up! Your movement does not match the bus ${bus} corridor. Please check with the conductor.`,
    voiceGotDown: (stop) =>
      `Journey completed at ${stop}. Have a safe day!`,
  };

const TA_BUNDLE: TranslationBundle = {
    appName: 'WAYLO',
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
    optimalBoardingTitle: 'சிறந்த ஏறும் நேரம்',
    optimalBoardingAvoidPeak: 'நெரிசல் நேரத்தைத் தவிர்க்கவும்',
    optimalBoardingNoData:
      'பயண நேரக் கூட்டத் தரவு இன்னும் இல்லை — பயணத்திற்குப் பின் கூட்ட நிலையைப் பதிவிடவும்.',
    commuterDashboardTitle: 'பயணிகள் புள்ளிவிவரம்',
    totalKmThisMonthLabel: 'இந்த மாத மொத்த தூரம்',
    tripsThisMonthLabel: 'இந்த மாத பயணங்கள்',
    topRouteLabel: 'அதிகம் பயணித்த வழி',
    routeFrequencyTab: 'வழித்தட எண்ணிக்கை',
    dailyDistanceTab: 'தினசரி தூரம்',
    commuterDashboardEmpty:
      'மாதாந்திர தூரம் மற்றும் வழித்தடப் போக்குகளைக் காண பயணத்தை முடித்து "நான் இறங்கிவிட்டேன்" என்பதைத் தட்டவும்.',
    loadSampleCommuteBtn: 'மாதிரி தரவைக் காட்டு',
    clearSampleCommuteBtn: 'மாதிரியை நீக்கு',
    sampleCommuteNotice: 'மாதிரி பயணப் போக்குகள் காட்டப்படுகின்றன.',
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
    darkMode: 'ஜெட் கருப்பு',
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
    voiceTestSample: 'வணக்கம்! நான் WAYLO, உங்கள் பேருந்து பயணத் தோழன். உங்கள் நிறுத்தம் வருவதற்கு முன்பு தெளிவாக நினைவூட்டுவேன்.',
    voiceConfirmRoute: (bus, dest) =>
      `${bus} பேருந்து ${dest} நோக்கி கண்காணிப்பு தொடங்கியது. நிறுத்தத்திற்கு முன் நான் உங்களுக்கு அறிவிப்பேன்.`,
    voiceAlertEarly: (dist, stop) =>
      `கவனம். ${stop} நிறுத்தம் இன்னும் சுமார் ${dist} மீட்டர் தூரத்தில் உள்ளது.`,
    voiceAlertApproaching: (dist, stop) =>
      `தயாராகுங்கள். ${stop} நிறுத்தம் இன்னும் ${dist} மீட்டரில் வருகிறது.`,
    voiceAlertFinal: (stop) =>
      `இறுதி எச்சரிக்கை! ${stop} நிறுத்தம் வந்துவிட்டது. இப்போது இறங்கத் தயாராகுங்கள்.`,
    voiceWrongBus: (bus) =>
      `கவனம்! நீங்கள் பயணிக்கும் பாதை ${bus} பேருந்து வழித்தடத்துடன் பொருந்தவில்லை. நடத்துனரிடம் கேட்டு உறுதி செய்யுங்கள்.`,
    voiceGotDown: (stop) =>
      `${stop} நிறுத்தத்தில் பயணம் முடிந்தது. பாதுகாப்பாகச் செல்லுங்கள்!`,
};

export const TRANSLATIONS: Record<SupportedLanguage, TranslationBundle> = {
  en: EN_BUNDLE,
  ta: TA_BUNDLE,
  hi: {
    ...EN_BUNDLE,
    tagline: 'भारतीय यात्रियों के लिए वॉइस-फर्स्ट बस यात्रा सहायक',
    navHome: 'खोजें',
    navTrack: 'ट्रैक',
    navSaved: 'सहेजे गए',
    navReports: 'अपडेट',
    navSettings: 'सेटिंग्स',
    onboardingTitle: 'अपना बस स्टॉप फिर कभी न चूकें।',
    onboardingSubtitle:
      'अपनी भाषा में गंतव्य बोलें, सही बस रूट की पुष्टि करें, और उतरने से पहले स्पष्ट आवाज़ व वाइब्रेशन अलर्ट पाएं।',
    chooseLanguage: 'अपनी पसंदीदा भाषा चुनें',
    continueToApp: 'WAYLO शुरू करें',
    speakDestination: 'बोलकर गंतव्य खोजें',
    listeningPrompt: 'सुन रहा हूँ… जैसे "T. Nagar", "Adyar" या "Tambaram" बोलें',
    stopListening: 'सुनना बंद करें',
    typeDestinationPlaceholder: 'या स्टॉप का नाम लिखें (जैसे T. Nagar, Adyar)',
    searchButton: 'बस खोजें',
    popularStops: 'लोकप्रिय स्टॉप',
    confirmRouteCta: 'बस कन्फर्म करें और ट्रैक शुरू करें',
    approachingStopTitle: 'आपका स्टॉप आने वाला है',
    finalStopAlertTitle: 'अब उतरने के लिए तैयार हो जाएं',
    acknowledgeAlert: 'मैंने अलर्ट सुन लिया',
    iGotDown: 'मैं उतर गया',
    replayVoice: 'आवाज़ फिर सुनें',
    settingsTitle: 'WAYLO सेटिंग्स',
    voiceGuidance: 'बोलकर वॉइस अलर्ट',
    voiceVolume: 'अलर्ट आवाज़ स्तर',
    vibrationAlerts: 'वाइब्रेशन अलर्ट',
    languageRoadmap: 'भारतीय भाषा समर्थन',
    voiceTestSample: 'नमस्ते! मैं WAYLO हूँ, आपका बस यात्रा साथी। आपके स्टॉप से पहले मैं आपको साफ़ आवाज़ में याद दिलाऊँगा।',
    voiceConfirmRoute: (bus, dest) =>
      `बस ${bus} से ${dest} के लिए ट्रैकिंग शुरू हो गई है। आपके स्टॉप से पहले मैं आपको अलर्ट करूँगा।`,
    voiceAlertEarly: (dist, stop) =>
      `ध्यान दें। ${stop} स्टॉप अब लगभग ${dist} मीटर दूर है।`,
    voiceAlertApproaching: (dist, stop) =>
      `तैयार हो जाइए। ${stop} स्टॉप बस ${dist} मीटर आगे है।`,
    voiceAlertFinal: (stop) =>
      `अंतिम अलर्ट! ${stop} स्टॉप बस आने वाला है। कृपया उतरने की तैयारी करें और मैं उतर गया दबाएँ।`,
    voiceWrongBus: (bus) =>
      `सावधान! आपकी दिशा बस ${bus} के रूट से मेल नहीं खा रही है। कृपया कंडक्टर से पूछकर जांच करें।`,
    voiceGotDown: (stop) =>
      `${stop} पर आपकी यात्रा पूरी हुई। सुरक्षित रहें!`,
  },
  te: {
    ...EN_BUNDLE,
    tagline: 'భారతీయ ప్రయాణికుల కోసం వాయిస్-ఫస్ట్ బస్సు సహాయకుడు',
    navHome: 'వెతకండి',
    navTrack: 'ట్రాక్',
    navSaved: 'సేవ్ చేసినవి',
    navReports: 'అప్‌డేట్స్',
    navSettings: 'సెట్టింగ్స్',
    onboardingTitle: 'మీ బస్సు స్టాప్‌ను మళ్లీ ఎప్పుడూ మిస్ అవ్వకండి.',
    onboardingSubtitle:
      'మీ భాషలో గమ్యాన్ని చెప్పండి, సరైన బస్సు రూట్‌ను నిర్ధారించి, దిగే ముందు వాయిస్ మరియు వైబ్రేషన్ అలర్ట్ పొందండి.',
    chooseLanguage: 'మీ భాషను ఎంచుకోండి',
    continueToApp: 'WAYLO ప్రారంభించండి',
    speakDestination: 'మాట్లాడి గమ్యం వెతకండి',
    listeningPrompt: 'వింటున్నాను… ఉదా. "T. Nagar" లేదా "Adyar" అని చెప్పండి',
    stopListening: 'ఆపండి',
    typeDestinationPlaceholder: 'లేదా స్టాప్ పేరు టైప్ చేయండి',
    searchButton: 'బస్సులు వెతకండి',
    popularStops: 'ప్రముఖ స్టాప్‌లు',
    confirmRouteCta: 'బస్సు నిర్ధారించి ట్రాక్ ప్రారంభించండి',
    approachingStopTitle: 'మీ స్టాప్ దగ్గర పడుతోంది',
    finalStopAlertTitle: 'ఇప్పుడు దిగడానికి సిద్ధంగా ఉండండి',
    acknowledgeAlert: 'నేను అలర్ట్ విన్నాను',
    iGotDown: 'నేను దిగిపోయాను',
    replayVoice: 'మళ్లీ వినండి',
    settingsTitle: 'WAYLO సెట్టింగ్స్',
    voiceGuidance: 'వాయిస్ అలర్ట్స్',
    voiceVolume: 'వాయిస్ వాల్యూమ్',
    vibrationAlerts: 'వైబ్రేషన్ అలర్ట్స్',
    languageRoadmap: 'భారతీయ భాషల మద్దతు',
    voiceTestSample: 'నమస్కారం! నేను WAYLO, మీ బస్సు ప్రయాణ సహాయకుడిని. మీ స్టాప్ వచ్చే ముందు స్పష్టంగా గుర్తు చేస్తాను.',
    voiceConfirmRoute: (bus, dest) =>
      `బస్సు ${bus} ${dest} వైపు ట్రాకింగ్ ప్రారంభమైంది. మీ స్టాప్ రాకముందే నేను అలర్ట్ ఇస్తాను.`,
    voiceAlertEarly: (dist, stop) =>
      `దయచేసి గమనించండి. ${stop} స్టాప్ సుమారు ${dist} మీటర్ల దూరంలో ఉంది.`,
    voiceAlertApproaching: (dist, stop) =>
      `సిద్ధంగా ఉండండి. ${stop} స్టాప్ మరో ${dist} మీటర్లలో ఉంది.`,
    voiceAlertFinal: (stop) =>
      `చివరి అలర్ట్! ${stop} స్టాప్ ఇక్కడే ఉంది. దయచేసి దిగడానికి సిద్ధమవ్వండి.`,
    voiceWrongBus: (bus) =>
      `జాగ్రత్త! మీరు వెళ్తున్న దారి బస్సు ${bus} రూట్‌కు సరిపోవడం లేదు. కండక్టర్‌ను అడిగి నిర్ధారించుకోండి.`,
    voiceGotDown: (stop) =>
      `${stop} వద్ద ప్రయాణం పూర్తయింది. సురక్షితంగా ఉండండి!`,
  },
  kn: {
    ...EN_BUNDLE,
    tagline: 'ಭಾರತೀಯ ಪ್ರಯಾಣಿಕರಿಗೆ ಧ್ವನಿ-ಆಧಾರಿತ ಬಸ್ ಮಾರ್ಗದರ್ಶಿ',
    navHome: 'ಹುಡುಕಿ',
    navTrack: 'ಟ್ರ್ಯಾಕ್',
    navSaved: 'ಉಳಿಸಿದವು',
    navReports: 'ಮಾಹಿತಿ',
    navSettings: 'ಸೆಟ್ಟಿಂಗ್ಸ್',
    onboardingTitle: 'ನಿಮ್ಮ ಬಸ್ ನಿಲ್ದಾಣವನ್ನು ಇನ್ನೆಂದೂ ತಪ್ಪಿಸಿಕೊಳ್ಳಬೇಡಿ.',
    onboardingSubtitle:
      'ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ನಿಲ್ದಾಣವನ್ನು ಹೇಳಿ, ಸರಿಯಾದ ಬಸ್ ಮಾರ್ಗವನ್ನು ಖಚಿತಪಡಿಸಿ, ಇಳಿಯುವ ಮೊದಲು ಧ್ವನಿ ಮತ್ತು ಕಂಪನದ ಎಚ್ಚರಿಕೆ ಪಡೆಯಿರಿ.',
    chooseLanguage: 'ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    continueToApp: 'WAYLO ಪ್ರಾರಂಭಿಸಿ',
    speakDestination: 'ಮಾತನಾಡಿ ಹುಡುಕಿ',
    listeningPrompt: 'ಕೇಳುತ್ತಿದೆ… ಉದಾ. "T. Nagar" ಅಥವಾ "Adyar" ಎಂದು ಹೇಳಿ',
    stopListening: 'ನಿಲ್ಲಿಸಿ',
    typeDestinationPlaceholder: 'ಅಥವಾ ನಿಲ್ದಾಣದ ಹೆಸರು ಟೈಪ್ ಮಾಡಿ',
    searchButton: 'ಬಸ್ ಹುಡುಕಿ',
    popularStops: 'ಪ್ರಮುಖ ನಿಲ್ದಾಣಗಳು',
    confirmRouteCta: 'ಬಸ್ ಖಚಿತಪಡಿಸಿ ಟ್ರ್ಯಾಕ್ ಪ್ರಾರಂಭಿಸಿ',
    approachingStopTitle: 'ನಿಮ್ಮ ನಿಲ್ದಾಣ ಹತ್ತಿರವಾಗುತ್ತಿದೆ',
    finalStopAlertTitle: 'ಈಗ ಇಳಿಯಲು ಸಿದ್ಧರಾಗಿ',
    acknowledgeAlert: 'ನಾನು ಎಚ್ಚರಿಕೆ ಕೇಳಿದ್ದೇನೆ',
    iGotDown: 'ನಾನು ಇಳಿದಿದ್ದೇನೆ',
    replayVoice: 'ಮತ್ತೆ ಕೇಳಿ',
    settingsTitle: 'WAYLO ಸೆಟ್ಟಿಂಗ್ಸ್',
    voiceGuidance: 'ಧ್ವನಿ ಎಚ್ಚರಿಕೆಗಳು',
    voiceVolume: 'ಧ್ವನಿ ಮಟ್ಟ',
    vibrationAlerts: 'ಕಂಪನ ಎಚ್ಚರಿಕೆ',
    languageRoadmap: 'ಭಾರತೀಯ ಭಾಷಾ ಬೆಂಬಲ',
    voiceTestSample: 'ನಮಸ್ಕಾರ! ನಾನು WAYLO, ನಿಮ್ಮ ಬಸ್ ಪ್ರಯಾಣದ ಸಹಾಯಕ. ನಿಮ್ಮ ನಿಲ್ದಾಣ ಬರುವ ಮುನ್ನ ಸ್ಪಷ್ಟವಾಗಿ ತಿಳಿಸುತ್ತೇನೆ.',
    voiceConfirmRoute: (bus, dest) =>
      `ಬಸ್ ${bus} ${dest} ಕಡೆಗೆ ಟ್ರ್ಯಾಕಿಂಗ್ ಪ್ರಾರಂಭವಾಗಿದೆ. ನಿಮ್ಮ ನಿಲ್ದಾಣದ ಮೊದಲು ನಾನು ನಿಮಗೆ ಎಚ್ಚರಿಸುತ್ತೇನೆ.`,
    voiceAlertEarly: (dist, stop) =>
      `ಗಮನಿಸಿ. ${stop} ನಿಲ್ದಾಣವು ಸುಮಾರು ${dist} ಮೀಟರ್ ದೂರದಲ್ಲಿದೆ.`,
    voiceAlertApproaching: (dist, stop) =>
      `ಸಿದ್ಧರಾಗಿ. ${stop} ನಿಲ್ದಾಣ ಇನ್ನು ${dist} ಮೀಟರ್ ಮುಂದೆ ಇದೆ.`,
    voiceAlertFinal: (stop) =>
      `ಕೊನೆಯ ಎಚ್ಚರಿಕೆ! ${stop} ನಿಲ್ದಾಣ ಬಂದಿದೆ. ದಯವಿಟ್ಟು ಇಳಿಯಲು ಸಿದ್ಧರಾಗಿ.`,
    voiceWrongBus: (bus) =>
      `ಎಚ್ಚರಿಕೆ! ನಿಮ್ಮ ಚಲನೆ ಬಸ್ ${bus} ಮಾರ್ಗಕ್ಕೆ ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ಕಂಡಕ್ಟರ್ ಬಳಿ ಪರಿಶೀಲಿಸಿ.`,
    voiceGotDown: (stop) =>
      `${stop} ನಲ್ಲಿ ಪ್ರಯಾಣ ಪೂರ್ಣಗೊಂಡಿದೆ. ಸುರಕ್ಷಿತವಾಗಿರಿ!`,
  },
  ml: {
    ...EN_BUNDLE,
    tagline: 'ഇന്ത്യൻ യാത്രക്കാർക്കായുള്ള വോയ്‌സ് ബസ് യാത്രാ സഹായി',
    navHome: 'തിരയുക',
    navTrack: 'ട്രാക്ക്',
    navSaved: 'സേവ് ചെയ്തവ',
    navReports: 'അപ്‌ഡേറ്റുകൾ',
    navSettings: 'സെറ്റിംഗ്സ്',
    onboardingTitle: 'ഇനിയൊരിക്കലും നിങ്ങളുടെ ബസ് സ്റ്റോപ്പ് നഷ്ടപ്പെടുത്തരുത്.',
    onboardingSubtitle:
      'നിങ്ങളുടെ ഭാഷയിൽ സ്ഥലം പറയുക, ശരിയായ ബസ് റൂട്ട് ഉറപ്പാക്കുക, ഇറങ്ങുന്നതിന് മുൻപ് ശബ്ദവും വൈബ്രേഷനും ലഭിക്കുക.',
    chooseLanguage: 'നിങ്ങളുടെ ഭാഷ തിരഞ്ഞെടുക്കുക',
    continueToApp: 'WAYLO തുടങ്ങുക',
    speakDestination: 'സംസാരിച്ച് തിരയുക',
    listeningPrompt: 'കേൾക്കുന്നു… ഉദാ. "T. Nagar" അല്ലെങ്കിൽ "Adyar" എന്ന് പറയുക',
    stopListening: 'നിർത്തുക',
    typeDestinationPlaceholder: 'അല്ലെങ്കിൽ സ്റ്റോപ്പിന്റെ പേര് ടൈപ്പ് ചെയ്യുക',
    searchButton: 'ബസ് തിരയുക',
    popularStops: 'പ്രധാന സ്റ്റോപ്പുകൾ',
    confirmRouteCta: 'ബസ് ഉറപ്പാക്കി ട്രാക്കിംഗ് തുടങ്ങുക',
    approachingStopTitle: 'നിങ്ങളുടെ സ്റ്റോപ്പ് അടുക്കുന്നു',
    finalStopAlertTitle: 'ഇപ്പോൾ ഇറങ്ങാൻ തയ്യാറാകൂ',
    acknowledgeAlert: 'ഞാൻ മുന്നറിയിപ്പ് കേട്ടു',
    iGotDown: 'ഞാൻ ഇറങ്ങി',
    replayVoice: 'വീണ്ടും കേൾക്കുക',
    settingsTitle: 'WAYLO സെറ്റിംഗ്സ്',
    voiceGuidance: 'ശബ്ദ മുന്നറിയിപ്പുകൾ',
    voiceVolume: 'ശബ്ദത്തിന്റെ അളവ്',
    vibrationAlerts: 'വൈബ്രേഷൻ മുന്നറിയിപ്പ്',
    languageRoadmap: 'ഇന്ത്യൻ ഭാഷാ പിന്തുണ',
    voiceTestSample: 'നമസ്കാരം! ഞാൻ WAYLO, നിങ്ങളുടെ ബസ് യാത്രാ സഹായിയാണ്. സ്റ്റോപ്പ് എത്തുന്നതിന് മുൻപ് ഞാൻ കൃത്യമായി അറിയിക്കും.',
    voiceConfirmRoute: (bus, dest) =>
      `ബസ് ${bus} ${dest}-ലേക്കുള്ള ട്രാക്കിംഗ് ആരംഭിച്ചു. സ്റ്റോപ്പ് എത്തുന്നതിന് മുൻപ് ഞാൻ അറിയിക്കാം.`,
    voiceAlertEarly: (dist, stop) =>
      `ശ്രദ്ധിക്കുക. ${stop} സ്റ്റോപ്പ് ഏകദേശം ${dist} മീറ്റർ അകലെയാണ്.`,
    voiceAlertApproaching: (dist, stop) =>
      `തയ്യാറാകൂ. ${stop} സ്റ്റോപ്പ് ഇനി ${dist} മീറ്റർ മുന്നിലാണ്.`,
    voiceAlertFinal: (stop) =>
      `അവസാന മുന്നറിയിപ്പ്! ${stop} സ്റ്റോപ്പ് എത്തിക്കഴിഞ്ഞു. ദയവായി ഇറങ്ങാൻ തയ്യാറാകൂ.`,
    voiceWrongBus: (bus) =>
      `മുന്നറിയിപ്പ്! നിങ്ങൾ പോകുന്ന വഴി ബസ് ${bus} റൂട്ടുമായി പൊരുത്തപ്പെടുന്നില്ല. ദയവായി കണ്ടക്ടറോട് ചോദിക്കുക.`,
    voiceGotDown: (stop) =>
      `${stop}-ൽ യാത്ര പൂർത്തിയായി. സുരക്ഷിതമായിരിക്കൂ!`,
  },
};
