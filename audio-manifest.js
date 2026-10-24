(() => {
  'use strict';

  // Logical phrases mapped to the recordings exactly as they exist on disk.
  // Original files are intentionally left in place, including spaces and double extensions.
  const vocabulary = Object.freeze({
    head: 'assets/audio/dictionary/head.mp3.mp3',
    eyes: 'assets/audio/dictionary/eyes.mp3.mp3',
    ears: 'assets/audio/dictionary/ears.mp3.mp3',
    nose: 'assets/audio/dictionary/nose.mp3.mp3',
    mouth: 'assets/audio/dictionary/mouth.mp3.mp3',
    arms: 'assets/audio/dictionary/arms.mp3.mp3',
    hands: 'assets/audio/dictionary/hands.mp3.mp3',
    // This supplied standalone recording is stored in intro/.
    legs: 'assets/audio/intro/legs.mp3.mp3',
    feet: 'assets/audio/dictionary/feet.mp3.mp3',
    tummy: 'assets/audio/dictionary/tummy.mp3.mp3'
  });

  window.SECRET_MONSTER_AUDIO = Object.freeze({
    vocabulary,
    home: Object.freeze({
      hello: 'assets/audio/intro/hello.mp3.mp3',
      welcome: 'assets/audio/intro/welcome.mp3.mp3',
      areYouReady: 'assets/audio/intro/are_you_ready.mp3.mp3',
      letsPlay: 'assets/audio/intro/lets_play.mp3.mp3',
      chooseMission: 'assets/audio/intro/choose_a_mission.mp3.mp3',
      discoverMonster: 'assets/audio/intro/discover_monster.mp3.mp3'
    }),
    dictionary: Object.freeze({
      learnBodyParts: 'assets/audio/dictionary/learn_body_parts.mp3.mp3'
    }),
    mission1: Object.freeze({
      intro: 'assets/audio/mission1/listen_and_tap_intro.mp3.mp3',
      find: Object.freeze({
        // These three recordings are stored outside mission1/ in the supplied files.
        head: 'assets/audio/dictionary/find_head.mp3.mp3',
        eyes: 'assets/audio/mission1/find_eyes.mp3.mp3',
        ears: 'assets/audio/mission1/find_ears.mp3.mp3',
        nose: 'assets/audio/mission1/find_nose.mp3.mp3',
        mouth: 'assets/audio/mission1/find_mouth.mp3.mp3',
        arms: 'assets/audio/mission1/find_arms.mp3.mp3',
        hands: 'assets/audio/intro/find_hands.mp3.mp3',
        legs: 'assets/audio/dictionary/find_legs.mp3.mp3',
        feet: 'assets/audio/mission1/find_feet.mp3.mp3',
        tummy: 'assets/audio/mission1/find_tummy.mp3.mp3'
      })
    }),
    mission2: Object.freeze({
      intro: 'assets/audio/mission 2/fix_intro.mp3.mp3',
      instruction: 'assets/audio/mission 2/fix_instruction.mp3.mp3',
      give: Object.freeze({
        head: 'assets/audio/mission2_fix_the_monster/give_monster_one_head.mp3.mp3',
        eyes: 'assets/audio/mission2_fix_the_monster/give_monster_two_eyes.mp3.mp3',
        ears: 'assets/audio/mission 2/give_ears.mp3.mp3',
        nose: 'assets/audio/mission 2/give_nose.mp3.mp3',
        mouth: 'assets/audio/mission 2/give_mouth.mp3.mp3',
        // This recording is stored in dictionary/ in the supplied files.
        arms: 'assets/audio/dictionary/give_arms.mp3.mp3',
        hands: 'assets/audio/mission2_fix_the_monster/give_monster_two_hands.mp3.mp3',
        legs: 'assets/audio/mission 2/give_legs.mp3.mp3',
        feet: 'assets/audio/mission 2/give_feet.mp3.mp3',
        tummy: 'assets/audio/mission 2/give_tummy.mp3.mp3'
      }),
      complete: 'assets/audio/mission 2/monster_fixed.mp3.mp3'
    }),
    mission3: Object.freeze({
      intro: 'assets/audio/mission3/count_intro.mp3.mp3',
      instruction: 'assets/audio/mission3/count_instruction.mp3.mp3',
      question: Object.freeze({
        eyes: 'assets/audio/mission3/how_many_eyes.mp3.mp3',
        ears: 'assets/audio/mission3/how_many_ears.mp3.mp3',
        noses: 'assets/audio/mission3/how_many_noses.mp3.mp3',
        mouths: 'assets/audio/mission3/how_many_mouths.mp3.mp3',
        arms: 'assets/audio/mission3/how_many_arms.mp3.mp3',
        hands: 'assets/audio/mission3/how_many_hands.mp3.mp3',
        legs: 'assets/audio/mission3/how_many_legs.mp3.mp3',
        feet: 'assets/audio/mission3/how_many_feet.mp3.mp3'
      }),
      number: Object.freeze({
        one: 'assets/audio/mission3/one.mp3.mp3',
        two: 'assets/audio/mission3/two.mp3.mp3',
        three: 'assets/audio/mission3/three.mp3.mp3',
        four: 'assets/audio/mission3/four.mp3.mp3',
        five: 'assets/audio/mission3/five.mp3.mp3'
      }),
      complete: 'assets/audio/mission3/count_complete.mp3.mp3'
    }),
    mission4: Object.freeze({
      intro: 'assets/audio/mission4_colours/colour_intro.mp3.mp3',
      instruction: 'assets/audio/mission4_colours/colour_instruction.mp3.mp3',
      question: Object.freeze({
        noseRed: 'assets/audio/mission4_colours/colour_nose_red.mp3.mp3',
        earsPink: 'assets/audio/mission4_colours/colour_ears_pink.mp3.mp3',
        tummyGreen: 'assets/audio/mission4_colours/colour_tummy_green.mp3.mp3',
        armsPurple: 'assets/audio/mission4_colours/colour_arms_purple.mp3.mp3',
        handsYellow: 'assets/audio/mission4_colours/colour_hands_yellow.mp3.mp3',
        feetOrange: 'assets/audio/mission4_colours/colour_feet_orange.mp3.mp3',
        legsBlue: 'assets/audio/mission4_colours/colour_legs_blue.mp3.mp3',
        earsOrange: 'assets/audio/mission4_colours/colour_ears_orange.mp3',
        tummyPink: 'assets/audio/mission4_colours/colour_tummy_pink.mp3 (2).mp3'
      }),
      ready: 'assets/audio/mission4_colours/monster_ready.mp3.mp3',
      dance: 'assets/audio/mission4_colours/monster_dance.mp3.mp3'
    }),
    mission5: Object.freeze({
      intro: 'assets/audio/mission5/memory_intro.mp3.mp3',
      turnTwoCards: 'assets/audio/mission5/turn_two_cards.mp3.mp3',
      findPair: 'assets/audio/mission5/find_a_pair.mp3.mp3',
      match: 'assets/audio/mission5/its_a_match.mp3.mp3',
      noMatch: 'assets/audio/mission5/not_a_match.mp3.mp3',
      rememberPictures: 'assets/audio/mission5/remember_pictures.mp3.mp3',
      allPairsFound: 'assets/audio/mission5/all_pairs_found.mp3.mp3',
      complete: 'assets/audio/mission5/amazing_memory.mp3.mp3'
    }),
    mission6: Object.freeze({
      intro: 'assets/audio/mission6/final_intro.mp3.mp3',
      ready: 'assets/audio/mission6/ready_for_five.mp3.mp3',
      instruction: 'assets/audio/mission6/final_instruction.mp3.mp3',
      whatIsThis: 'assets/audio/mission6/what_is_this.mp3.mp3',
      whatAreThese: 'assets/audio/mission6/what_are_these.mp3.mp3',
      prompt: Object.freeze({
        nose: 'assets/audio/mission6/touch_your_nose.mp3.mp3',
        ears: 'assets/audio/mission6/touch_your_ears.mp3.mp3',
        hands: 'assets/audio/mission6/show_your_hands.mp3.mp3',
        feet: 'assets/audio/mission6/show_your_feet.mp3.mp3'
      }),
      count: Object.freeze({
        eyes: 'assets/audio/mission6/monster_eyes_question.mp3.mp3',
        ears: 'assets/audio/mission6/monster_ears_question.mp3.mp3'
      }),
      grade5: 'assets/audio/mission6/youve_got_a_five.mp3.mp3',
      grade4: 'assets/audio/mission6/youve_got_a_four.mp3.mp3',
      practise: 'assets/audio/mission6/keep_practising.mp3.mp3'
    }),
    feedback: Object.freeze({
      praise: Object.freeze({
        brilliant: 'assets/feedback/brilliant.mp3.mp3',
        fantastic: 'assets/feedback/fantastic.mp3.mp3',
        excellent: 'assets/feedback/excellent.mp3.mp3',
        greatJob: 'assets/feedback/great_job.mp3.mp3',
        wellDone: 'assets/feedback/well_done.mp3.mp3',
        thatsRight: 'assets/feedback/thats_right.mp3.mp3',
        super: 'assets/feedback/super.mp3.mp3',
        doingGreat: 'assets/feedback/doing_great.mp3.mp3'
      }),
      incorrect: Object.freeze({
        tryAgain: 'assets/feedback/try_again.mp3.mp3',
        haveAnotherGo: 'assets/feedback/have_another_go.mp3.mp3',
        listenAgain: 'assets/feedback/listen_again.mp3.mp3'
      }),
      youDidIt: 'assets/feedback/you_did_it.mp3.mp3',
      magicStar: 'assets/feedback/magic_star.mp3.mp3',
      missionComplete: 'assets/feedback/mission_complete.mp3.mp3',
      anotherMission: 'assets/feedback/another_mission.mp3.mp3'
    }),
    final: Object.freeze({
      sixMissionsComplete: 'assets/final/six_missions_complete.mp3.mp3',
      magicIsWorking: 'assets/final/magic_is_working.mp3.mp3',
      hereComesMonster: 'assets/final/here_comes_monster.mp3.mp3',
      monsterExpert: 'assets/final/monster_expert.mp3.mp3',
      proudOfYou: 'assets/final/proud_of_you.mp3.mp3',
      thankYou: 'assets/final/thank_you.mp3.mp3',
      seeYou: 'assets/final/see_you.mp3.mp3'
    })
  });
})();
