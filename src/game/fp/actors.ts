/**
 * The night's actors as Astra drew them (docs/art/looks/brochure.md, "### Night life"): each animal
 * that looks at you shows a level pair of eyes read from its own posed head, and one warning you or
 * coming for you is eased back along its own -Z so a long muzzle stays in front of the eye.
 *
 * In the dome the monitor charts the real breach (`breachChart`) and the claw takes the man (`stageGrab`).
 * Outside the door the large one takes the small one on a fixed mark under one lamp post (`stageBite`).
 * A member who dies for you steps into the leap and takes it on the shoulder (`stageHit`).
 *
 * The screen (fpScreen.ts) calls `begin` with each frame's view, the entity layer calls `placed` on
 * every entity once it is placed and posed, and `pairs` is then the frame's eyes for `eyePairs` and
 * `lights` the staged lamps' for the night's light.
 */
import { Color, Euler, MeshBasicMaterial, Quaternion, ShaderMaterial, Vector3, type Material, type Mesh, type Object3D } from 'three'
import { animalGaze, approachFace, breachChart, coatInk, coatTin, farAnimal, fallenPieces, riseAdvance, setCoat, spoorLamp, spoorPieces, stageBite, stageGrab, stageHit, watcherGaze, worldLights, type Coat, type Gaze, type Light } from '../../assets/looks/brochure/index.ts'
import { breakdown } from '../../assets/looks/brochure/answers.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView, FirstPersonView, Glint, OpeningView, SceneryView, TurnedView, Vec3 } from '../../contract/view.ts'
import { LARGE } from '../../core/data/animals.ts'
import { AMMO, SAVE, SCENE_HOLD } from '../../core/data/breach.ts'
import { EYES, FALLEN, FAR_SHAPES, GAIT, GIVE_WAY, GUARD_SCENE, HIT_READ, HOLD, HURT_GAIT, LIFE, MANTLE, NIGHT_BODY, NIGHT_PRINT, NOTICE, RISE, SAVE_LIGHT, STANCE, TURNED_READ, WATCH, WATCHER, WITNESS } from '../../core/data/look.ts'
import { PACKS, SPECIES } from '../../core/data/species.ts'
import { guardSceneSeconds } from '../../core/guardScene.ts'
import { PROWL_LOOK } from '../../core/data/prowl.ts'
import type { HorrorLook } from '../horror/look.ts'
import { TOWARD_YOU, facesYou, gaveGround } from '../../core/breach/nightBody.ts'
import { eyeTone } from './eyes.ts'
import { placeOf, placeOfLaid, playSave, shotsOf, struggleOf, type Save, type Struck } from './save.ts'

type Species = keyof typeof EYES.assets

const isAnimal = (asset: string): asset is Species => asset in EYES.assets

export interface Actors {
  /** `seconds`: the screen's own clock, which only runs forward (the drawn turns of NOTICE are timed on it). */
  begin(view: FirstPersonView, seconds: number): void
  placed(e: EntityView, instance: AssetInstance): void
  /** The eyes of every animal placed since `begin` that the view says is looking at you, and the bite's large one once it looks up. */
  pairs(): readonly Gaze[]
  /** The lights of the bite's lamp post while it stands. */
  lights(): readonly Light[]
  /**
   * Look's ask (asks/actors.md 2026-12-19T03:32Z, for `saveFlash`): the men whose scene crossed one of his shots (save.ts
   * `shotsOf`) since the frame before, posed; none for a shot already past when the page opened. Call after the frame is placed.
   */
  shots(): readonly AssetInstance[]
}

/** `pens`: the level's, for the dome's monitor. */
/** `ground`: how high the ground is at a place, for a scene staged over it (a guard's run). */
export function createActors(pens: SceneryView['animals'] = [], horror: HorrorLook | null = null, ground?: (x: number, z: number) => number): Actors {
  let looking: ReadonlyMap<string, Glint['kind']> = new Map()
  let you = { x: 0, z: 0 }
  let eye = { x: 0, y: 0, z: 0 }
  /** How much farther than in the mist he sees this frame, metres. */
  let farther = 0
  const shapes = farShapes()
  const turns = noticeYou()
  const rises = riseAndSettle()
  const hits = hitRead()
  const gaits = gait()
  const doors = doorClips()
  const travel = travelling()
  let now = 0
  let pairs: Gaze[] = []
  let bite: OpeningView['bite']
  let large: AssetInstance | null = null
  let largeAs: EntityView | null = null
  let post: { key: string; lights: Light[] } | null = null
  let posted = false
  let intercept: FirstPersonView['intercept']
  let camera: FirstPersonView['camera'] | null = null
  /** R140: each man who saved you this night, by his key, his scene fixed from where you stood when it began (save.ts). */
  const saves = new Map<string, Save>()
  /** Each save's scene clock at the frame before (look's `shots`), and the saves whose shot fell between it and this frame. */
  const clocks = new WeakMap<Save, number>()
  let firing: Save[] = []
  /** Seconds since the hit that began `save`: the rules' scene clock while it runs, then the frame clock. */
  // Round twenty (R160, FirstPersonView.falls): a man whose fall you have not seen is drawn where the view's clock holds him.
  const sceneSeconds = (save: Save): number => falls[save.member] ?? (intercept?.member === save.member ? intercept.seconds : now - save.start)
  let falls: NonNullable<FirstPersonView['falls']> = {}
  /** While a member's scene runs: where he is, the animal on him, and how far the others have stepped out of the way (GIVE_WAY). */
  let way: { man: Vec3; by: string | null; share: number } | null = null
  const animals = new Map<string, AssetInstance>()
  /** Round thirteen (R154): where each animal was drawn at the end of this frame and the frame before, for a scene to begin from. */
  let drawn = new Map<string, Struck>()
  let drawnBefore = new Map<string, Struck>()
  /** Where the fallen members lie, this frame's and last frame's (the entity layer may place him after his animal). */
  let men: Vec3[] = []
  let menBefore: Vec3[] = []
  /** Each corpse's gap from you when it fell on you (Infinity: it was not falling on you), kept for the night. */
  const fallen = new Map<string, number>()
  const charted = new WeakSet<AssetInstance>()
  let dome: AssetInstance | null = null
  let claw: { instance: AssetInstance; sweep: number } | null = null
  // A measuring tool (tools/actors/seen-frames.ts) draws the frame without the eyes, or without the animals and their eyes, to count what of the print they are,
  // or (tools/actors/edge.ts) with every animal flat magenta, to find its whole outline; play never sets it.
  let bare: 'eyes' | 'animals' | 'mask' | undefined
  /** Round fourteen, step 4: this frame's painted coats by key (FirstPersonView.coats). */
  let coats: NonNullable<FirstPersonView['coats']> = {}
  const wears = (key: string, instance: AssetInstance): Coat | null => {
    const named = coats[key]
    setCoat(instance, named ?? null)
    return coatTin(named)
  }
  /** With `animals`, the one animal to draw at no size (tools/actors/shot-frames.ts: the animal a shot hit); all of them when unset. */
  let only: string | undefined
  /** Round sixteen: this frame's turned pack hunters (FirstPersonView.turned), and where the rules lay each entity (a mourned body). */
  let turned: NonNullable<FirstPersonView['turned']> = {}
  /** R232: this frame's prowling pairs (FirstPersonView.prowls). */
  let prowls: NonNullable<FirstPersonView['prowls']> = {}
  let laid = new Map<string, Vec3>()
  /** Each wounded pack hunter's wounded side (art/second-fight's woundSide), fixed on the frame it was hit, for the night. */
  const wounds = new Map<string, -1 | 1>()
  /** Each caller's turn onto you, latched on the first frame of its `turnCall` (art/night-reads' `callYaw`). */
  const calls = new Map<string, number>()
  let gazed: string[] = []
  return {
    begin(view, seconds) {
      now = seconds
      horror?.begin(view, seconds)
      bare = (globalThis as { __fpBare?: 'eyes' | 'animals' | 'mask' }).__fpBare
      only = (globalThis as { __fpBareOnly?: string }).__fpBareOnly
      looking = new Map(view.glints.map((g) => [g.key, g.kind]))
      // A staging tool may paint a staged night's animals (tools/actors/coat-stage.ts); play never sets it.
      coats = view.coats ?? (globalThis as { __fpCoats?: FirstPersonView['coats'] }).__fpCoats ?? {}
      turned = view.turned ?? {}
      prowls = view.prowls ?? {}
      laid = new Map(view.entities.map((x) => [x.key, x.at]))
      you = { x: view.camera.at.x, z: view.camera.at.z }
      // R439, 651: what is far off is far from where it is seen: in a telescope from near it.
      eye = view.scope?.at ?? view.camera.at
      farther = NIGHT_PRINT.overMetres * (view.over ?? 0)
      pairs = []
      // A staging tool reads whose eyes were drawn this frame (tools/actors/rise-frames.ts); play never reads it.
      ;(globalThis as { __fpGazed?: string[] }).__fpGazed = gazed = []
      bite = view.opening?.bite
      large = null
      posted = false
      intercept = view.intercept
      falls = view.falls ?? {}
      camera = view.camera
      // R140: his scene begins with the rules' event, as it chose it (the view's `guardSave`); a staging tool may hand one
      // to a staged night (tools/actors/save-stage.ts); play never sets it.
      const started = view.guardSave ?? (globalThis as { __fpGuardSave?: FirstPersonView['guardSave'] }).__fpGuardSave
      const man = started && view.entities.find((x) => x.key === started.member)
      if (started && man && !saves.has(man.key)) {
        const into = intercept?.member === man.key ? intercept.seconds : 0
        const stood = started.striker === undefined ? {} : { stood: { ...started.striker, yaw: Math.atan2(view.camera.at.x - started.striker.x, view.camera.at.z - started.striker.z) } }
        saves.set(man.key, { member: man.key, by: started.by, scene: started.scene, ...placeOf(started.scene, view.camera.at, man.at.y, view.camera.yaw), start: seconds - into, eye: view.camera.at, ...stood, ...(ground === undefined || started.by.startsWith('opening:') || Math.abs(ground(man.at.x, man.at.z) - man.at.y) > 0.6 ? {} : { ground }) })
      }
      // A reload back past his death, or a new night: his scene is undone.
      for (const key of saves.keys()) if (view.entities.find((x) => x.key === key)?.clip !== 'death') saves.delete(key)
      // Round twelve: until his first shot a pack hunter's scene keeps to where you stand and look (GUARD_SCENE.followSeconds),
      // so he comes in where you look then, turning or running. A large animal's stays where the rules lay it (stunDownAt).
      for (const save of saves.values()) {
        const high = (x: number, z: number): number => (save.ground === undefined ? save.mark.y : save.ground(x, z))
        // The night's own scenes stand where the rules have laid him; the control room's, whose rules do not follow you, follows your eye.
        const man = save.by.startsWith('opening:') ? undefined : view.entities.find((x) => x.key === save.member)
        if (save.scene.kind !== 'pack') continue
        if (man?.clip === 'death') Object.assign(save, placeOfLaid(save.scene, man, high))
        else if (sceneSeconds(save) < GUARD_SCENE.followSeconds) Object.assign(save, placeOf(save.scene, view.camera.at, high(view.camera.at.x, view.camera.at.z), view.camera.yaw))
      }
      // Round twenty-one, step 2 (art/post-scene): a man held unseen at the meet fights on in the kit's struggle loop, latched as he is first seen.
      for (const save of saves.values()) save.struggle = struggleOf(save, falls[save.member], seconds)
      const falling = intercept && view.entities.find((x) => x.key === intercept!.member)
      // Round sixteen, step 4: he is where his scene draws him (last frame's), not where the rules lay him, when it draws him.
      const drawnMan = intercept && saves.get(intercept.member)?.guard?.root.position
      way = intercept && falling ? { man: drawnMan ? { x: drawnMan.x, y: drawnMan.y, z: drawnMan.z } : falling.at, by: intercept.by, share: wayShare(intercept.seconds) } : null
      firing = []
      for (const save of saves.values()) {
        const t = sceneSeconds(save)
        const was = clocks.get(save)
        clocks.set(save, t)
        if (was !== undefined && shotsOf(save).some((s) => was < s && s <= t)) firing.push(save)
      }
      hits.begin(view, seconds)
      animals.clear()
      drawnBefore = drawn
      drawn = new Map()
      menBefore = men
      men = []
      dome = null
      claw = null
    },
    placed(e, instance) {
      // art/night-life: the first frame shows the real breach on the dome's monitor, once per dome.
      if (e.key === 'opening:dome' && e.asset === 'opening.dome') {
        if (!charted.has(instance)) breachChart(instance, { animals: pens })
        charted.add(instance)
        dome = instance
      }
      if (e.key === 'opening:claw') claw = { instance, sweep: e.clipTime }
      // The man at the console panics as the claw comes through, is hooked at half sweep and lifted with it, in the dome's frame.
      if (e.key.startsWith('opening:member:') && dome) stageGrab(dome, instance, claw?.instance, e.clipTime, claw?.sweep)
      // R82, art/night-life: the bite, staged by the kit after ordinary placement; the opening's chase stays as it is.
      if (e.key === 'opening:large') {
        ;[large, largeAs] = [instance, e]
        // R221: the opening's animal is the one the night has out, in the coat it was painted.
        wears(e.key, instance)
      }
      if (e.key === 'opening:small' && bite && large) {
        const eyes = stageBite(bite.large, large, instance, bite.mark, bite.facing, bite.seconds)
        if (eyes) pairs.push(eyes)
      }
      if (e.key === 'opening:post') {
        // Its light goes with its glass: out as the lamp gives, and to and fro with it in the wind (446).
        const key = `${e.at.x}|${e.at.z}|${e.facing}|${e.clip}|${e.roll ?? 0}`
        if (post?.key !== key) post = { key, lights: worldLights(instance.root) }
        posted = true
      }
      // art/night-life: the leaper is held at the guard's shoulder for the kit's first 0.81 s of his
      // fall, then lies where the rules put it. R123: his fall is played across the scene (WITNESS.fall).
      if (e.asset === 'person.detail' && e.clip === 'death') men.push(e.at)
      if (e.asset.startsWith('person.') || e.asset === 'prop.fall') horror?.person(e, instance)
      const save = saves.get(e.key)
      if (save && e.clip === 'death') {
        save.guard = instance
        playSave(save, sceneSeconds(save), eye)
      }
      // His mark grows under him in the art's scene, which drops his rifle inside his own clip.
      const marked = saves.get(e.key.slice(0, e.key.lastIndexOf(':')))
      if (marked && e.key.endsWith(':fall')) {
        marked.stain = instance
        playSave(marked, sceneSeconds(marked), eye)
      }
      if (marked && e.key.endsWith(':rifle')) instance.root.visible = false
      // R385: the one that took him is placed and turned by what it does over him, and by nothing else.
      if (e.over !== undefined && isAnimal(e.asset)) {
        wears(e.key, instance)
        horror?.animal(e, instance)
        return
      }
      if (e.key.startsWith('opening:') && isAnimal(e.asset)) {
        // R334: the raptor a guard's shot takes off you is his scene's, as any that strikes in the night.
        const on = [...saves.values()].findLast((x) => x.by === e.key)
        if (on) {
          if (on.animal === undefined) on.struck = drawnBefore.get(e.key) ?? on.stood ?? null
          on.animal = instance
          playSave(on, sceneSeconds(on), eye)
        }
        const at = instance.root
        drawn.set(e.key, { x: at.position.x, y: at.position.y, z: at.position.z, yaw: at.rotation.y })
        // The bite poses the large one when the small one comes: both are whole only then.
        if (e.key === 'opening:small' && bite && large) horror?.animal(largeAs ?? e, large)
        if (e.key !== 'opening:large' || !bite) horror?.animal(e, instance)
      }
      if (e.key.startsWith('opening:') || !isAnimal(e.asset)) return
      if (bare === 'animals' && (only === undefined || only === e.key)) return void instance.root.scale.setScalar(0)
      animals.set(e.key, instance)
      // Round fourteen, step 4 (R150): it wears the coat it was painted by day, in Astra's night paint (setCoat); unpainted, its own.
      const coat = wears(e.key, instance)
      // LIFE: each animal's own seed for the clips' looking round, so a pack on one clock does not move as one.
      instance.root.userData.lifeSeed ??= seedOf(e.key)
      // STANCE: its own stance, from where it is first drawn and its id, so a pack's members and its places differ.
      if (PACK.has(e.asset)) instance.root.userData.stance ??= stanceOf(e)
      // Round sixteen (art/second-fight): the rig reads the wounded side, the side its pair's focus lies and the waiting
      // watcher's focus from its root before it is posed (docs/art/looks/brochure.md, "The second fight").
      // R231, R232: one of a prowling pair is drawn as the rules have it, walking its ground, standing with its head up or its
      // nose down, asleep, and never turned to you by the view: which way it faces is the way it sees.
      const doing = prowls[e.key]
      if (doing !== undefined && doing !== 'comes' && e.clip !== 'death') {
        const shown = gaits.place(e, instance, now, true)
        rises.place(shown, instance, now, false, PROWL_LOOK.easesSeconds)
        // As any other: not through your eye, whatever it is about (two-2, 043 and 1626).
        giveGround(e, instance, eye)
        // Shot as it goes about its night, it falls as any other does.
        hits.stood(e, instance, now)
        const at = instance.root
        drawn.set(e.key, { x: at.position.x, y: at.position.y, z: at.position.z, yaw: at.rotation.y })
        if (looking.has(e.key)) {
          pairs.push(animalGaze(e.asset, instance.root, false))
          gazed.push(e.key)
        }
        // Its body reads from afar whatever it does: asleep, eating or on its round is what a player watches for.
        shapes.place(e, instance, eye, true, coat, farther)
        if (bare === 'mask') instance.root.traverse((o) => (o as Mesh).isMesh && ((o as Mesh).material = MASK))
        horror?.animal(e, instance)
        return
      }
      const turn = turned[e.key]
      secondFight(e, instance, turn, you, drawnBefore.get(e.key), turn?.mourns === undefined ? undefined : laid.get(turn.mourns), wounds)
      // Round twenty (art/night-reads, "Turn from the last bearing"): the view stands a caller facing you from its growl's
      // first frame; it carries the turn from its last drawn heading (`callYaw`, latched), so its rig leads with the head and
      // brings the feet round under it in place of a snap.
      if (e.clip === 'turnCall') {
        let turned = calls.get(e.key)
        if (turned === undefined) {
          const was = drawnBefore.get(e.key)
          calls.set(e.key, (turned = was ? Math.atan2(Math.sin(e.facing - was.yaw), Math.cos(e.facing - was.yaw)) : 0))
        }
        instance.root.userData.callYaw = turned
      } else if (calls.delete(e.key)) delete instance.root.userData.callYaw
      // GAIT: one the view draws walking steps as far as it goes, and stands when it stands.
      // Art/night-turns: the hurt one of a pair never paces; it limps with its head on you (`travelYaw`).
      e = gaits.place(e, instance, now, turn?.phase === 'keep' && !turn.hurt && across(e, you))
      lurch(e, instance, you)
      e = holding(e, instance, now)
      e = doors.place(e, instance, you, turn, now)
      if (!isAnimal(e.asset)) return
      // The gap from where the rules stand it: travel, hits and collision keep that place.
      const gap = Math.hypot(you.x - e.at.x, you.z - e.at.z)
      /** Round sixteen, step 4: drawn turned to the man of a scene (giveWay), its eyes off you. */
      let turnedToHim = false
      const facing = facesYou(e, you)
      // One going home does not turn back to you as it stands (NOTICE); its look back is `lookBack`.
      turns.place(turn?.phase === 'gone' ? { ...e, clip: null } : e, instance, you, now)
      mantleOver(e, instance, [...men, ...menBefore])
      // Art/night-turns: one going home holds the heading its give-up handed it, with no turn of the riser's on top.
      rises.place(e, instance, now, turn?.phase === 'gone')
      if (!travel.place(e, instance, you, turn, now)) headOn(e, instance, you, looking.has(e.key))
      mateLook(e, instance, turn, hurtMateOf(e, turned, laid), now)
      if (e.clip === 'death') {
        // A corpse keeps the ease of the moment it fell on you, so it does not slide off as you pass it
        // again (lane/actors round two); one first seen already lying stays where the rules lay it.
        let fell = fallen.get(e.key)
        if (fell === undefined) fallen.set(e.key, (fell = facing && e.clipTime < instance.clipLength('death') ? gap : Infinity))
        // One laid where there is room for it is not in his face either.
        if (fell < Infinity && e.tilt === undefined) approachFace(instance, e.asset, fell)
      } else {
        // Alive again (a reload went back past its death): its next fall is a new one.
        fallen.delete(e.key)
        if (facing && e.clip !== null && TOWARD_YOU.has(e.clip)) approachFace(instance, e.asset, gap)
        else giveGround(e, instance, eye)
        if (way && e.key !== way.by && !e.key.startsWith('opening:')) turnedToHim = giveWay(e, instance, eye, way.man, way.share, camera?.yaw ?? null)
      }
      watchYou(e, instance, you)
      hits.place(e, instance, now)
      // The animal of a scene is the scene's until a large one has risen from its stun (Addendum 15) and is its own again.
      const on = [...saves.values()].findLast((x) => x.by === e.key && !x.free)
      if (on) {
        // R154: it struck from where it stood in your frame; the scene begins there (GUARD_SCENE.struck).
        // Round fifteen: not drawn the frame before, where the rules say it stood (gameplay's `guardSaves.striker`), facing you.
        if (on.animal === undefined) on.struck = drawnBefore.get(e.key) ?? on.stood ?? null
        on.animal = instance
        playSave(on, sceneSeconds(on), eye)
      }
      const r = instance.root
      drawn.set(e.key, { x: r.position.x, y: r.position.y, z: r.position.z, yaw: r.rotation.y })
      turnedPose(e, instance, you, turn)
      // Round nineteen, step 2 (art/night-turns: "Force reads = true for the active pair including the turn beats"): a turned pair
      // hunter is always in its night body. Round eighteen's pale stagger was its absence: `struck`, `knockdown` and the hurt
      // gaits are not among NIGHT_BODY.clips, so the fog greyed the wounded one's own colours pale beside its darkened mate.
      shapes.place(e, instance, eye, (turn !== undefined && PAIR.has(e.asset)) || reads(e, looking.has(e.key)), coat, farther)
      // The mask's colour stays on the meshes: the tool draws it last, then loads the page again.
      if (bare === 'mask') instance.root.traverse((o) => (o as Mesh).isMesh && ((o as Mesh).material = MASK))
      else if (!horror?.struck(e, instance)) hits.flash(e, instance, now)
      horror?.animal(e, instance)
      // The eyes on you go out as it turns to him, and a dead or stunned one has none.
      // Round seventeen, step 3 (R162 (2): "the pairs that follow are seen: two lit points ... so that a player can count who is
      // waiting"; art/second-fight's handoff): a follower watching or pacing carries Astra's watcher's eyes (watcherGaze, its
      // blink on its own clock), in place of its ordinary pair, whether or not it gives one this frame.
      // Round eighteen (TURNED_READ.lookBack, .pace): a running pair looking back at you, and a follower walking at you or from
      // you with its head on you, carry them as well: the watcher's eyes show only where the head is on you.
      // Round nineteen (TURNED_READ.leave): one that has given you up, standing or turning to go, carries them too, so they go
      // out as its head comes round from you; once it has turned it has none.
      // A null gaze puts both out (art/night-turns: "Use watcherGaze after pose ... during the run, follow and both door clips").
      const watches = turn?.phase === 'keep' || turn?.phase === 'run' || turn?.phase === 'quit' || turn?.phase === 'gone'
      if (watches && e.clip !== null && WATCHER_CLIPS.has(e.clip) && PAIR.has(e.asset)) {
        const gaze = watcherGaze(e.asset as 'animal.velociraptor' | 'animal.dilophosaurus', instance.root, eye, now + (seedOf(e.key) % WATCHER.blinkSeconds))
        if (gaze) {
          // Art/night-turns: unchanged, its `woundSide` with it (the hurt one's pair is one dim point).
          pairs.push(gaze)
          gazed.push(e.key)
        }
        return
      }
      const tone = on || turnedToHim ? null : eyeTone(e, looking.get(e.key), facing, gap)
      if (!tone) return
      pairs.push({ ...animalGaze(e.asset, instance.root, tone === 'coming'), ...(tone === 'still' ? { still: true } : {}) })
      gazed.push(e.key)
    },
    // Hiding one animal hides its eyes with it (it is not placed); the others keep theirs.
    pairs: () => (bare === undefined || (bare === 'animals' && only !== undefined) ? pairs : []),
    // Round twenty, step 4 (the coordinator: "so a stranger sees who the animal turned to"): a man while his scene runs carries
    // his own light (SAVE_LIGHT), so where he comes in at the frame's edge he stands lit, not in the dark beyond the lamps.
    lights: () => [...(posted && post ? post.lights : []), ...[...saves.values()].flatMap((save): Light[] => {
      const at = save.guard?.root.position
      return at && sceneSeconds(save) < guardSceneSeconds(save.scene) ? [[at.x, at.y + SAVE_LIGHT.height, at.z, SAVE_LIGHT.power]] : []
    })],
    shots: () => firing.flatMap((save) => (save.guard ? [save.guard] : [])),
  }
}

const PACK: ReadonlySet<string> = new Set(['animal.velociraptor', 'animal.dilophosaurus', 'animal.compy'])
/** The clips in which a turned pair hunter carries the watcher's eyes (when its head is on you). */
const WATCHER_CLIPS: ReadonlySet<string> = new Set(['watch', 'pace', 'walk', 'limp', 'limpRun', 'run', 'giveUp', 'lookBack'])
/** TURNED_READ.pace: you stand across its way, neither ahead of it nor behind it. */
const across = (e: EntityView, you: { x: number; z: number }): boolean => {
  const off = Math.abs(turnTo(e.at, e.facing, you))
  const most = (TURNED_READ.pace.acrossDegrees * Math.PI) / 180
  return off >= most && off <= Math.PI - most
}
/** A key's seconds of offset into LIFE's beats, the same for the key every night (0 to LIFE.seedSeconds). */
const seedOf = (key: string): number => {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  // Mixed, so keys a character apart (actor:12, actor:13) land far apart.
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  h ^= h >>> 16
  return ((h >>> 0) / 4294967296) * LIFE.seedSeconds
}

/**
 * Round five, step 2 (art/morning, "First person"; stranger H: "a teal figure by a bench (a body? a guard sitting?)"):
 * a member who died taking a hit for you is drawn as the prone release cut (person.detail variant 12 + his roster
 * index) from his death's first sample, and once his fall has settled (the scene's fall played out, or his death clip,
 * FALLEN.settleSeconds) his mark on the ground and his dropped rifle lie with him for the rest of the night.
 */
export function fallen(entities: readonly EntityView[], intercept: FirstPersonView['intercept']): EntityView[] {
  const out: EntityView[] = []
  for (const e of entities) {
    if (e.asset !== 'person.detail' || e.clip !== 'death' || !e.key.startsWith('member:')) {
      out.push(e)
      continue
    }
    const body = { ...e, variant: FALLEN.releaseVariant + ((((e.variant ?? 0) % 6) + 6) % 6) }
    out.push(body)
    // The man of a drawn scene has his from its start: it grows his mark under him and hides the rifle, his clip's own (Actors.placed, save.ts).
    const settled = (intercept?.member === e.key && intercept.by !== null) || e.clipTime >= FALLEN.settleSeconds
    if (settled) out.push(...fallenPieces(body))
  }
  return out
}

/** STANCE: 0 as drawn, 1 low, 2 tall: the place's own turn of the three, then one on per id, so neighbours in a pack differ. */
export const stanceOf = (e: EntityView): number => {
  const id = Number(e.key.slice(e.key.lastIndexOf(':') + 1)) || 0
  const place = seedOf(`${Math.round(e.at.x / STANCE.placeMetres)}|${Math.round(e.at.z / STANCE.placeMetres)}`) / LIFE.seedSeconds
  return (Math.floor(place * STANCE.kinds) + id) % STANCE.kinds
}

/**
 * Round four, step 3 (MANTLE): a fodder animal eating beside a fallen member is the one R123 keeps busy on him;
 * it is posed again mantling over him (runners.ts reads `mantle` on its root), and one that has left him is not.
 */
export function mantleOver(e: EntityView, instance: AssetInstance, men: readonly Vec3[]): void {
  if (!PACK.has(e.asset)) return
  const over = e.clip === 'eat' && men.some((m) => Math.hypot(m.x - e.at.x, m.z - e.at.z) <= MANTLE.metres)
  if (over === (instance.root.userData.mantle === true)) return
  instance.root.userData.mantle = over
  if (e.clip) instance.setPose(e.clip, e.clipTime)
}

/** Clips a pack animal goes between while it has not come for you: feeding, watching and warning (05 rule 4). */
const STANDING: ReadonlySet<string | null> = new Set(['eat', 'idle', 'watch', 'warn'])
const wrap = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle))
const smooth = (t: number): number => t * t * (3 - 2 * t)

/**
 * Round seven, step 2 (RISE; 05 rule 4: "it rises, shadows you and hisses; back off and it settles"): a pack animal
 * between feeding, watching and warning eases from the pose it showed to the one the rules ask for, rising into its
 * warning over RISE.riseSeconds and settling out of it over RISE.settleSeconds; and its body comes round to its heading
 * at a walking turn while its head leads, so a watcher is seen to follow you and a settler to turn back to its food.
 * One whose warning's clock runs back (you have left its sight) is drawn standing down at once.
 * Called after the pose and the NOTICE turn; the bones' own transforms are blended (the root keeps the rules' place).
 */
export function riseAndSettle(): { place(e: EntityView, instance: AssetInstance, now: number, held?: boolean, every?: number): void } {
  const q = new Quaternion()
  const r = new Quaternion()
  interface Shown { clip: string | null; warned: number; at: number; yaw: number; bones: Object3D[]; posed: Float64Array; out: Float64Array; written: boolean; from: Float64Array | null; since: number; fade: number }
  const shown = new WeakMap<AssetInstance, Shown>()
  const read = (bones: readonly Object3D[], into: Float64Array): void =>
    bones.forEach((b, i) => {
      const k = i * 10
      into.set([b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w, b.scale.x, b.scale.y, b.scale.z], k)
    })
  const write = (bones: readonly Object3D[], from: Float64Array): void =>
    bones.forEach((b, i) => {
      const k = i * 10
      b.position.set(from[k]!, from[k + 1]!, from[k + 2]!)
      b.quaternion.set(from[k + 3]!, from[k + 4]!, from[k + 5]!, from[k + 6]!)
      b.scale.set(from[k + 7]!, from[k + 8]!, from[k + 9]!)
    })
  return {
    // R232: `every`, seconds: whatever clip follows whatever other, it eases from the one to the other in so long (a prowling pair).
    place(e, instance, now, held = false, every) {
      if (!PACK.has(e.asset)) return
      const { root } = instance
      let s = shown.get(instance)
      if (!s || now - s.at > RISE.staleSeconds) {
        const bones: Object3D[] = []
        root.traverse((o) => o !== root && bones.push(o))
        s = { clip: e.clip, warned: e.clip === 'warn' ? e.clipTime : 0, at: now, yaw: root.rotation.y, bones, posed: new Float64Array(bones.length * 10), out: new Float64Array(bones.length * 10), written: false, from: null, since: now, fade: 0 }
        shown.set(instance, s)
        read(bones, s.posed)
        s.out.set(s.posed)
        return
      }
      // Its warning's clock is its sight clock past the mark (firstPersonView warnedFor): running back, you are out of its
      // sight and it stands down, so it is drawn watching from the first frame, not hissing on for seconds.
      let clip = e.clip
      if (clip === 'warn') {
        const back = e.clipTime < s.warned - 1e-6 || (s.clip === 'idle' && e.clipTime <= s.warned + 1e-6)
        s.warned = e.clipTime
        if (back && instance.clips.includes('idle')) {
          clip = holding({ ...e, clip: 'idle', clipTime: now }, instance, now).clip
          if (clip === 'idle') instance.setPose('idle', now)
        }
      }
      const cur = new Float64Array(s.bones.length * 10)
      read(s.bones, cur)
      // A bone this frame's pose left alone still holds last frame's blend: it is put back to what the pose gave it.
      if (s.written)
        for (let i = 0; i < s.bones.length; i++) {
          const k = i * 10
          let same = true
          for (let j = 0; j < 10 && same; j++) same = cur[k + j] === s.out[k + j]
          if (same) cur.set(s.posed.subarray(k, k + 10), k)
        }
      const dt = now - s.at
      s.at = now
      const standing = every !== undefined || STANDING.has(clip)
      if (clip !== s.clip) {
        s.from = every !== undefined || (standing && STANDING.has(s.clip)) ? s.out.slice() : null
        s.since = now
        s.fade = every ?? (clip === 'warn' ? RISE.riseSeconds : RISE.settleSeconds)
        s.clip = clip
      }
      s.posed = cur
      const share = s.from ? (now - s.since) / s.fade : 1
      if (s.from && share < 1) {
        const k = smooth(Math.max(0, share))
        const out = new Float64Array(cur.length)
        for (let i = 0; i < s.bones.length; i++) {
          const b = i * 10
          for (const j of [0, 1, 2, 7, 8, 9]) out[b + j] = s.from[b + j]! + (cur[b + j]! - s.from[b + j]!) * k
          q.set(s.from[b + 3]!, s.from[b + 4]!, s.from[b + 5]!, s.from[b + 6]!)
          r.set(cur[b + 3]!, cur[b + 4]!, cur[b + 5]!, cur[b + 6]!)
          q.slerp(r, k)
          out.set([q.x, q.y, q.z, q.w], b + 3)
        }
        write(s.bones, out)
        s.out = out
        s.written = true
      } else {
        s.from = null
        if (s.written) write(s.bones, cur)
        s.out = cur.slice()
        s.written = false
      }
      // The body comes round at a walking turn, the head ahead of it; out of these clips it is where the rules put it.
      const wanted = root.rotation.y
      if (!standing || held || every !== undefined) return void (s.yaw = wanted)
      const most = (RISE.turnDegreesPerSecond * Math.PI) / 180
      const off = wrap(wanted - s.yaw)
      s.yaw = wrap(s.yaw + Math.max(-most * dt, Math.min(most * dt, off)))
      root.rotation.y = s.yaw
      const head = root.getObjectByName('skull') ?? root.getObjectByName('head')
      const lead = (RISE.headDegrees * Math.PI) / 180
      if (head) head.rotation.y += Math.max(-lead, Math.min(lead, wrap(wanted - s.yaw)))
    },
  }
}

/**
 * Round fourteen, step 2 (art/answers, "Waiting pack"; the owner: "The problem with smart enemies is that if the player doesn't
 * see it it doesn't matter"): a pack hunter the view stands in its idle (holding at its spot while another goes in, which the
 * rules give as a stalk that has stopped and `gait` stands; quiet under your rifle, WARY; looked up from its food) plays
 * Astra's `watch` instead, on the screen's clock from its own place in the loop, `HOLD.phaseStep` of the loop on per id, so no
 * two of a pack move together. A compy has no watch and stands in its idle. Returns the entity as drawn.
 */
export function holding(e: EntityView, instance: AssetInstance, now: number): EntityView {
  if (e.clip !== 'idle' || !PACK.has(e.asset) || !instance.clips.includes('watch')) return e
  const id = Number(e.key.slice(e.key.lastIndexOf(':') + 1)) || 0
  const clipTime = now + ((id * HOLD.phaseStep) % 1) * instance.clipLength('watch')
  instance.setPose('watch', clipTime)
  return { ...e, clip: 'watch', clipTime }
}

/**
 * HOLD: a watching hunter keeps its head on you as its body shifts and turns under it (as far as `headDegrees` from the
 * body's line), its clip's own looking round kept at `searchShare` on top, so it looks off and comes back to you.
 */
export function headOn(e: EntityView, instance: AssetInstance, you: { x: number; z: number }, looking = false): void {
  // Round fifteen, step 4 (lane/pack's second fight: a turned pair follows you in view, walking with you): a pack hunter on
  // the move whose eyes the view says are on you (its glints) keeps its head on you as it walks or limps. Round nineteen: a
  // turned pair hunter on the move turns its head by art/night-turns' `travelYaw` instead (`travelling`), and round
  // sixteen's skull-only look back over the shoulder (to 120 degrees, TURNED_READ.lookBack) is gone with it.
  const moving = looking && PACK.has(e.asset) && (e.clip === 'walk' || e.clip === 'limp' || e.clip === 'limpRun')
  if (e.clip !== 'watch' && !moving) return
  const { root } = instance
  const head = root.getObjectByName('skull') ?? root.getObjectByName('head')
  if (!head?.parent) return
  root.updateMatrixWorld(true)
  const carried = euler.setFromQuaternion(head.parent.getWorldQuaternion(q), 'YXZ').y
  const most = (HOLD.headDegrees * Math.PI) / 180
  const lock = Math.max(-most, Math.min(most, wrap(Math.atan2(you.x - root.position.x, you.z - root.position.z) - carried)))
  head.rotation.y = lock + HOLD.searchShare * head.rotation.y
}
const q = new Quaternion()
const euler = new Euler()
const clamp01 = (t: number): number => Math.min(1, Math.max(0, t))

/** Art/second-fight's two rigs: the pair hunters the second fight turns. */
const PAIR: ReadonlySet<string> = new Set(['animal.velociraptor', 'animal.dilophosaurus'])

/**
 * Round sixteen (art/second-fight's handoff, docs/art/looks/brochure.md "The second fight"): what the rig reads from its root
 * before it is posed. A wounded one carries its `woundSide` (toward you in the frame before the round turned it; a tie -1)
 * through its struck, its limps, pace, watch and rise; a follower's `packSide` is toward you and a mourner's toward its dead
 * mate (`mate`), the rig's local +X being (cos yaw, -sin yaw); a follower holds its focus (`packFocus`). All cleared otherwise.
 */
function secondFight(e: EntityView, instance: AssetInstance, turn: TurnedView | undefined, you: { x: number; z: number }, before: Struck | undefined, mate: Vec3 | undefined, wounds: Map<string, -1 | 1>): void {
  const data = instance.root.userData
  if (!PAIR.has(e.asset) || turn === undefined) {
    delete data.woundSide
    delete data.packSide
    delete data.packFocus
    if (turn === undefined) wounds.delete(e.key)
    return
  }
  const sideOf = (yaw: number, at: { x: number; z: number }, to: { x: number; z: number }): -1 | 1 => ((to.x - at.x) * Math.cos(yaw) - (to.z - at.z) * Math.sin(yaw) > 1e-6 ? 1 : -1)
  if (turn.hurt) {
    let side = wounds.get(e.key)
    if (side === undefined) wounds.set(e.key, (side = before ? sideOf(before.yaw, before, you) : -1))
    data.woundSide = side
  } else delete data.woundSide
  const to = mate ?? (turn.phase === 'keep' || turn.phase === 'run' ? you : undefined)
  if (to === undefined) delete data.packSide
  else data.packSide = sideOf(Math.atan2(you.x - e.at.x, you.z - e.at.z), e.at, to)
  if (turn.phase === 'keep') data.packFocus = true
  else delete data.packFocus
}

/**
 * Round sixteen (art/second-fight; R162): a follower rising plays Astra's `rise` (its long step frees it from the rail behind,
 * `riseAdvance` toward you, kept through the warning), then `warn`; the mate of one your round killed plays her `mourn` (down
 * to the body twice, then the call) and goes from it into `warn`. Coming in, the drawn step goes back over
 * TURNED_READ.rise.inSeconds to where the rules stand it. Called once it is placed.
 */
export function turnedPose(e: EntityView, instance: AssetInstance, you: { x: number; z: number }, turn: TurnedView | undefined): void {
  if (turn === undefined || !PAIR.has(e.asset) || (turn.phase !== 'rise' && turn.phase !== 'in')) return
  const { root } = instance
  const toYou = Math.atan2(you.x - root.position.x, you.z - root.position.z)
  const gesture = turn.mourns === undefined ? 'rise' : 'mourn'
  if (!instance.clips.includes(gesture)) return
  const length = instance.clipLength(gesture)
  const advance = (seconds: number): void => {
    if (gesture !== 'rise') return
    const metres = riseAdvance(e.asset as 'animal.velociraptor' | 'animal.dilophosaurus', Math.min(seconds, length)) * e.scale
    root.position.x += Math.sin(toYou) * metres
    root.position.z += Math.cos(toYou) * metres
  }
  if (turn.phase === 'in') {
    const k = 1 - smooth(clamp01(turn.seconds / TURNED_READ.rise.inSeconds))
    if (k > 0) {
      const x = root.position.x
      const z = root.position.z
      advance(length)
      root.position.x = x + (root.position.x - x) * k
      root.position.z = z + (root.position.z - z) * k
    }
    return
  }
  root.rotation.set(0, toYou, 0, 'YXZ')
  if (turn.seconds < length) instance.setPose(gesture, turn.seconds)
  else if (instance.clips.includes('warn')) instance.setPose('warn', turn.seconds - length)
  advance(turn.seconds)
}

/**
 * Round eighteen, step 4 (art/night-bodies' `watch` with `watchYaw`; the brief's "which of a pair is hurt", 0 of 12 staged
 * wounds): the whole one of a following pair, standing in its watch, looks over its shoulder at its hurt mate for
 * TURNED_READ.mate.forSeconds of every `everySeconds` (from its key's own place in that), eased in and out over `easeSeconds`,
 * its eyes off you meanwhile (watcherGaze); the rest of the time its head is on you (headOn). Posed again over headOn's turn.
 */
function mateLook(e: EntityView, instance: AssetInstance, turn: TurnedView | undefined, mate: Vec3 | undefined, now: number): void {
  const data = instance.root.userData
  const M = TURNED_READ.mate
  const p = (now + seedOf(e.key)) % M.everySeconds
  const share = smooth(clamp01(Math.min(p, M.forSeconds - p) / M.easeSeconds))
  if (turn?.phase !== 'keep' || turn.hurt || mate === undefined || e.clip !== 'watch' || share <= 0) {
    delete data.watchYaw
    return
  }
  const r = instance.root.rotation.y
  const dx = mate.x - instance.root.position.x
  const dz = mate.z - instance.root.position.z
  const toMate = Math.atan2(dx * Math.cos(r) - dz * Math.sin(r), dx * Math.sin(r) + dz * Math.cos(r))
  data.watchYaw = toMate * share
  instance.setPose('watch', e.clipTime)
}

/**
 * Round nineteen, steps 1 and 3 (R167 (1): "The player sees it go: the pair stands in the frame, turns, and its eyes go out";
 * art/night-turns' `giveUp` and `lookBack`, docs/art/looks/brochure.md "Night turns"): one of a pair that has given you up
 * stands (`quit`) where the door left it, in its watch, its head on you. Going (`gone`), it plays Astra's `giveUp` on the
 * screen's clock from where it stood and facing you as it stood (lane/pack stands it still for WOUND.goneTurnSeconds): its
 * hips lead the half turn, its eyes hold through her frame 15 and peel away by 18, its turn the way `packSide` says (its
 * key's own). Then it walks or limps home on the rules' heading, and once it has gone TURNED_READ.leave.lookBackMetres it
 * looks back at you once over the shoulder nearer you (`lookBack`, its gait's clock kept in `walkTime`), its eyes on you for
 * that moment. Returns the entity as drawn (its clip the gesture's while one plays).
 */
function doorClips(): { place(e: EntityView, instance: AssetInstance, you: { x: number; z: number }, turn: TurnedView | undefined, now: number): EntityView } {
  interface Going { mark: { x: number; z: number }; yaw: number; side: -1 | 1; start?: number; from?: { x: number; z: number }; walked: number; glance?: number; toward?: -1 | 1 }
  const going = new Map<string, Going>()
  return {
    place(e, instance, you, turn, now) {
      const data = instance.root.userData
      const door = turn?.phase === 'quit' || turn?.phase === 'gone'
      if (!door || !PAIR.has(e.asset) || !instance.clips.includes('giveUp')) {
        if (going.delete(e.key)) delete data.walkTime
        return e
      }
      const { root } = instance
      let g = going.get(e.key)
      if (g === undefined)
        going.set(e.key, (g = { mark: { x: root.position.x, z: root.position.z }, yaw: Math.atan2(you.x - root.position.x, you.z - root.position.z), side: (seedOf(e.key) * 1000) % 2 < 1 ? -1 : 1, walked: 0 }))
      if (turn!.phase === 'quit') {
        // Standing, as it stood: its mark and its face to you kept for the turn.
        g.mark = { x: root.position.x, z: root.position.z }
        g.yaw = Math.atan2(you.x - root.position.x, you.z - root.position.z)
        return e
      }
      g.start ??= now - turn!.seconds
      const t = now - g.start
      const length = instance.clipLength('giveUp')
      if (t < length) {
        root.position.x = g.mark.x
        root.position.z = g.mark.z
        root.rotation.y = g.yaw
        data.packSide = g.side
        data.packFocus = true
        delete data.travelYaw
        delete data.watchYaw
        instance.setPose('giveUp', t)
        return { ...e, clip: 'giveUp', clipTime: t }
      }
      delete data.packFocus
      if (g.from !== undefined) g.walked += Math.hypot(root.position.x - g.from.x, root.position.z - g.from.z)
      g.from = { x: root.position.x, z: root.position.z }
      const after = (TURNED_READ.leave.lookBackMetres[e.asset === 'animal.velociraptor' ? 0 : 1] ?? 0) * e.scale
      if (g.glance === undefined && g.walked >= after && (e.clip === 'walk' || e.clip === 'limp')) {
        g.glance = now
        // Toward you in its own frame (+X is (cos yaw, -sin yaw)); a tie takes the other side to its turn.
        const x = (you.x - root.position.x) * Math.cos(root.rotation.y) - (you.z - root.position.z) * Math.sin(root.rotation.y)
        g.toward = Math.abs(x) < 1e-6 ? (-g.side as -1 | 1) : x > 0 ? 1 : -1
      }
      const glance = g.glance === undefined ? Infinity : now - g.glance
      if (glance < instance.clipLength('lookBack') && (e.clip === 'walk' || e.clip === 'limp')) {
        data.packSide = g.toward
        data.walkTime = Math.max(0, e.clipTime)
        instance.setPose('lookBack', glance)
        return { ...e, clip: 'lookBack', clipTime: glance }
      }
      delete data.walkTime
      return e
    },
  }
}

/**
 * Round nineteen, step 3 (art/night-turns: "Replace skull-only tracking with `travelYaw`"; round eighteen's 120 degree skull
 * turn would have looked a broken neck close up): a turned pair hunter on the move whose head is on you (a follower walking
 * or limping, either of a running pair looking back, as `headOn` chose) carries its bearing to you in its own frame as
 * `travelYaw` (positive toward its local +X; the rig spreads it over shoulders, neck and skull and holds it to 150 degrees),
 * eased toward it at TURNED_READ.travel.degreesPerSecond and kept on one shoulder across the seam behind it, and is posed
 * again at its gait's time. Returns whether it did, so `headOn` keeps to the rest.
 */
function travelling(): { place(e: EntityView, instance: AssetInstance, you: { x: number; z: number }, turn: TurnedView | undefined, now: number): boolean } {
  const held = new Map<string, { yaw: number; at: number }>()
  return {
    place(e, instance, you, turn, now) {
      const data = instance.root.userData
      const gait = e.clip === 'walk' || e.clip === 'run' || e.clip === 'limp' || e.clip === 'limpRun'
      const on = turn !== undefined && PAIR.has(e.asset) && gait && (turn.phase === 'run' || turn.phase === 'keep')
      if (!on) {
        held.delete(e.key)
        delete data.travelYaw
        return false
      }
      const r = instance.root.rotation.y
      const dx = you.x - instance.root.position.x
      const dz = you.z - instance.root.position.z
      let want = Math.atan2(dx * Math.cos(r) - dz * Math.sin(r), dx * Math.sin(r) + dz * Math.cos(r))
      const was = held.get(e.key)
      // Behind it, keep the shoulder it already looks over.
      if (was !== undefined && Math.abs(want) > (5 * Math.PI) / 6 && Math.sign(want) !== Math.sign(was.yaw)) want = Math.sign(was.yaw) * Math.abs(want)
      const most = ((TURNED_READ.travel.degreesPerSecond * Math.PI) / 180) * (was === undefined ? 0 : Math.max(0, now - was.at))
      const yaw = was === undefined ? want : was.yaw + Math.max(-most, Math.min(most, want - was.yaw))
      held.set(e.key, { yaw, at: now })
      data.travelYaw = yaw
      if (e.clip !== null) instance.setPose(e.clip, e.clipTime)
      return true
    },
  }
}

/** Round eighteen: a following hunter's hurt mate, where the rules have it: the nearest other turned one that is hurt, within TURNED_READ.mate.withinMetres. */
function hurtMateOf(e: EntityView, turned: NonNullable<FirstPersonView['turned']>, laid: ReadonlyMap<string, Vec3>): Vec3 | undefined {
  let best: Vec3 | undefined
  let near: number = TURNED_READ.mate.withinMetres
  for (const [key, t] of Object.entries(turned)) {
    const at = laid.get(key)
    if (key === e.key || !t.hurt || at === undefined) continue
    const d = Math.hypot(at.x - e.at.x, at.z - e.at.z)
    if (d <= near) [best, near] = [at, d]
  }
  return best
}

/** The turn about +Y that brings an animal at `at` facing `facing` round to face `you`, -PI to PI. */
const turnTo = (at: Vec3, facing: number, you: { x: number; z: number }): number => {
  const off = Math.atan2(you.x - at.x, you.z - at.z) - facing
  return Math.atan2(Math.sin(off), Math.cos(off))
}

/**
 * Round four, step 1 (NOTICE): a fodder animal standing in its idle clip turns its body to you as you come
 * within reach; the first of those near it at once, each other one after the one before it. The rules'
 * heading is unchanged; only the drawing turns, so its eyes (read from the posed head) come round with it.
 */
export function noticeYou(): { place(e: EntityView, instance: AssetInstance, you: { x: number; z: number }, now: number): void } {
  const turning = new Map<string, { x: number; z: number; from: number }>()
  return {
    place(e, instance, you, now) {
      if (!PACK.has(e.asset) || (e.clip !== 'idle' && e.clip !== 'watch')) return void turning.delete(e.key)
      const gap = Math.hypot(you.x - e.at.x, you.z - e.at.z)
      let turn = turning.get(e.key)
      if (turn && gap > NOTICE.metres + NOTICE.leaveMetres) return void turning.delete(e.key)
      if (!turn) {
        if (gap > NOTICE.metres) return
        let last = -Infinity
        for (const [key, t] of turning) if (key !== e.key && Math.hypot(t.x - e.at.x, t.z - e.at.z) <= NOTICE.packMetres) last = Math.max(last, t.from)
        turn = { x: e.at.x, z: e.at.z, from: Math.max(now, last + NOTICE.followSeconds) }
        turning.set(e.key, turn)
      }
      turn.x = e.at.x
      turn.z = e.at.z
      const share = Math.min(1, Math.max(0, (now - turn.from) / NOTICE.turnSeconds))
      instance.root.rotation.y = e.facing + share * share * (3 - 2 * share) * turnTo(e.at, e.facing, you)
    },
  }
}

/**
 * Round four, step 1 (BODY_ROOM; stranger F walked into a raptor's head): the rules give an animal no
 * room of its own, so when the eye stands inside an animal's box (widened by the margin, under its top)
 * the drawn animal is moved straight away from the eye until the eye is outside it.
 */
export function giveGround(e: EntityView, instance: AssetInstance, eye: Vec3): void {
  const { position, rotation } = instance.root
  const to = gaveGround(e, position, rotation.y, eye)
  position.x = to.x
  position.z = to.z
}

/** GIVE_WAY: how far the others have stepped out of the line to a member `seconds` into his scene, 0 to 1. */
export function wayShare(seconds: number): number {
  const end = WITNESS.holdUntilSeconds + WITNESS.outSeconds
  const k = Math.min(seconds / GIVE_WAY.inSeconds, (end - seconds) / GIVE_WAY.outSeconds, 1)
  return k <= 0 ? 0 : smooth(k)
}

/**
 * Round eight, step 3 (GIVE_WAY; round seven's own frames: a second warning raptor "screams close in your face and hides
 * the man for most of it"): while a member's scene runs, an animal other than the one on him that stands between your
 * eye and him (nearer than he is, and within `degrees` of the line to him past its own half width as seen from the eye)
 * steps aside: it is swung round the eye, at the gap it stands at, to the near side of the line until it clears it,
 * by `share` of the way. It keeps its pose and its eyes; only where it is drawn changes, and only for the scene.
 * Round sixteen, step 4 (round fifteen's frames: in sprawling's saveAhead a second dilophosaurus "stands in your face on the
 * right for the whole scene", which reads as the next hit and not as a rescue): given your look (`lookYaw`), any such animal
 * nearer than him also stands back to SCENE_HOLD.standMetres along its line from the eye, leaves the middle of the frame
 * (SCENE_HOLD.middleDegrees either side of the look, past its half width) on its own side, and turns its body to him.
 * Returns whether it is drawn turned to him (half the way or more), so its eyes are off you.
 */
export function giveWay(e: EntityView, instance: AssetInstance, eye: Vec3, man: Vec3, share: number, lookYaw: number | null = null): boolean {
  if (share <= 0) return false
  const root = instance.root
  let ax = root.position.x - eye.x
  let az = root.position.z - eye.z
  const mx = man.x - eye.x
  const mz = man.z - eye.z
  const gap = Math.hypot(ax, az)
  const toMan = Math.hypot(mx, mz)
  if (gap < 1e-6 || toMan < 1e-6 || gap > toMan + GIVE_WAY.beyondMetres) return false
  const [w, , l] = assetSpec(e.asset).size
  const halfAt = (metres: number): number => Math.atan2((Math.max(w, l) * e.scale) / 2, metres)
  /** Swings the drawn place about the eye by `turn` (the same sense as atan2's cross over dot). */
  const swing = (turn: number): void => {
    const c = Math.cos(turn)
    const sn = Math.sin(turn)
    ;[ax, az] = [ax * c - az * sn, ax * sn + az * c]
  }
  const offFrom = (x: number, z: number): number => Math.atan2(x * az - z * ax, x * ax + z * az)
  // Round eighteen (gameplay's SCENE_HOLD, round twenty): the rules now stand the striker's pack and any hunter near you off
  // through the scene, SCENE_HOLD.standMetres out or more and out of the middle of your look on its own side; this is only
  // the ease into where they hold it, so it goes as far and to the same side.
  if (lookYaw !== null) {
    const back = Math.max(gap, SCENE_HOLD.standMetres)
    const k = (gap + (back - gap) * share) / gap
    ax *= k
    az *= k
  }
  const drawnGap = Math.hypot(ax, az)
  const off = offFrom(mx, mz)
  const clear = (GIVE_WAY.degrees * Math.PI) / 180 + halfAt(drawnGap)
  if (Math.abs(off) < clear) swing(((off < 0 ? -clear : clear) - off) * share)
  if (lookYaw !== null) {
    const lx = -Math.sin(lookYaw)
    const lz = -Math.cos(lookYaw)
    const fromLook = offFrom(lx, lz)
    const middle = (SCENE_HOLD.middleDegrees * Math.PI) / 180 + halfAt(drawnGap)
    // Its own side of the look; on the look's line, the side the man is not on.
    const manSide = Math.atan2(lx * mz - lz * mx, lx * mx + lz * mz) < 0 ? -1 : 1
    const side = Math.abs(fromLook) > 1e-6 ? Math.sign(fromLook) : -manSide
    if (Math.abs(fromLook) < middle) swing((side * middle - fromLook) * share)
  }
  root.position.x = eye.x + ax
  root.position.z = eye.z + az
  if (lookYaw === null) return false
  const toHim = Math.atan2(man.x - root.position.x, man.z - root.position.z)
  root.rotation.y += wrap(toHim - root.rotation.y) * share
  return share >= 0.5
}

/**
 * Round three, step 5 (WATCH): a large plant-eater near you that is not charging, striking or down turns
 * its neck and head to follow you, so going round it is a decision. Its body keeps the rules' heading.
 * The turn is set, not added, over what the clip posed, so a frame drawn twice turns once.
 */
export function watchYou(e: EntityView, instance: AssetInstance, you: { x: number; z: number }): void {
  // R381, 2026-12-29: and whoever of his has come to its fence by the road, a small one too.
  if ((!(WATCH.assets as readonly string[]).includes(e.asset) && !e.key.startsWith('dear:')) || !(WATCH.clips as readonly (string | null)[]).includes(e.clip)) return
  const neck = instance.root.getObjectByName('neck')
  const head = instance.root.getObjectByName('head')
  if (!neck || !head) return
  const to = { x: you.x - e.at.x, z: you.z - e.at.z }
  const share = Math.min(1, Math.max(0, (WATCH.metres - Math.hypot(to.x, to.z)) / WATCH.fadeMetres))
  if (share === 0) return
  // Its front is +Z turned by its facing; the turn about Y that brings +Z onto you, in its own frame.
  const across = to.x * Math.cos(e.facing) - to.z * Math.sin(e.facing)
  const along = to.x * Math.sin(e.facing) + to.z * Math.cos(e.facing)
  const most = (WATCH.maxDegrees * Math.PI) / 180
  const turn = share * Math.min(most, Math.max(-most, Math.atan2(across, along)))
  neck.rotation.y = turn * WATCH.neckShare
  head.rotation.y = turn * (1 - WATCH.neckShare)
}

const BODY_ASSETS: ReadonlySet<string> = new Set(NIGHT_BODY.assets)
const BODY_CLIPS: ReadonlySet<string | null> = new Set(NIGHT_BODY.clips)

/** NIGHT_BODY: a hunter risen (its clip, or the rules say it looks at you) or on the move, whose body is drawn to read. One asleep or feeding stays hidden. */
export const reads = (e: EntityView, looking: boolean): boolean => BODY_ASSETS.has(e.asset) && e.clip !== 'death' && e.clip !== 'eat' && (looking || BODY_CLIPS.has(e.clip))

/**
 * Lane/actors round ten, for look's muzzle flash (MUZZLE_FLASH, lane/look 8754671c): the flash's share this frame, 0 the
 * night's own, 1 the shot's instant. Look sets it from `NightFrame.flash` each frame; a far shape takes it toward
 * FAR_SHAPES.flashColour, less with distance and none from `flashByMetres` (the flash's own reach), as a near body takes
 * the eye's light in the stock.
 */
export const farFlash = { value: 0 }

/**
 * R102, lane/actors round two (FAR_SHAPES): an animal past the fog's first metres is a flat dark shape
 * against the fog's lit band, and one past `depthMetres` is scaled about the eye to stand there on its
 * own line of sight, so it covers in the frame just what it would where it stands and the far plane
 * no longer swallows it. Its own materials come back when it comes in.
 * Round ten, step 2 (NIGHT_BODY): one that `reads` is drawn, nearer, in the kit's own night stock with NIGHT_BODY defined
 * (the same uniforms), which darkens it and lets it cut the fog and the mist on its way out to the far shape.
 */
/*
 * `farther`: how much farther than in the mist he sees from over it, metres (NIGHT_PRINT.overMetres by FirstPersonView.over): one within that
 * stands where it stands. Drawn in at `depthMetres` it hung in the air before the trees between, and threw no shadow (2026-12-27).
 */
export function farShapes(): { place(e: EntityView, instance: AssetInstance, eye: Vec3, reads?: boolean, coat?: Coat | null, farther?: number): void } {
  const own = new WeakMap<Mesh, Material | Material[]>()
  /** Art/night-turns: a painted large animal's meshes are drawn far even where a neck or horn lies past the camera plane. */
  const culled = new WeakMap<Mesh, boolean>()
  const shape = new WeakMap<AssetInstance, MeshBasicMaterial>()
  const bodies = new WeakMap<Material, Material>()
  const meshes = (instance: AssetInstance): Mesh[] => {
    const out: Mesh[] = []
    instance.root.traverse((o) => (o as Mesh).isMesh && out.push(o as Mesh))
    return out
  }
  const restore = (instance: AssetInstance): void => {
    for (const mesh of meshes(instance)) {
      const was = own.get(mesh)
      if (was === undefined) continue
      mesh.material = was
      own.delete(mesh)
      const cull = culled.get(mesh)
      if (cull !== undefined) mesh.frustumCulled = cull
      culled.delete(mesh)
    }
  }
  /** The kit's night stock with NIGHT_BODY defined, its uniforms shared, so the frame's lamps and clock reach it; other materials as they are. */
  const bodyOf = (material: Material): Material => {
    if (!(material instanceof ShaderMaterial) || !material.defines?.NIGHT) return material
    let body = bodies.get(material)
    if (!body) {
      const copy = material.clone()
      copy.uniforms = material.uniforms
      copy.defines = { ...material.defines, NIGHT_BODY: 1 }
      bodies.set(material, (body = copy))
    }
    return body
  }
  return {
    place(e, instance, eye, reads = false, coat = null, farther = 0) {
      if (e.asset === 'animal.compy') return
      const { root } = instance, depth = FAR_SHAPES.depthMetres + farther
      const metres = Math.hypot(root.position.x - eye.x, root.position.y - eye.y, root.position.z - eye.z)
      // Past the fog's first metres even a lit one is eaten by the fog in its own colours; as a shape it
      // stands out of the band, and the more so crossing a lit pool.
      const far = metres > FAR_SHAPES.fromMetres && metres <= FAR_SHAPES.toMetres
      restore(instance)
      if (!far) {
        if (!reads || metres <= NIGHT_BODY.fromMetres) return
        for (const mesh of meshes(instance)) {
          if (Array.isArray(mesh.material)) continue
          const body = bodyOf(mesh.material)
          if (body === mesh.material) continue
          own.set(mesh, mesh.material)
          mesh.material = body
        }
        return
      }
      if (metres > depth) {
        const k = depth / metres
        root.position.set(eye.x + (root.position.x - eye.x) * k, eye.y + (root.position.y - eye.y) * k, eye.z + (root.position.z - eye.z) * k)
        root.scale.multiplyScalar(k)
      }
      const past = metres <= depth ? 0 : Math.min(1, (metres - depth) / Math.max(1, FAR_SHAPES.toMetres - depth))
      const opacity = 1 - (1 - FAR_SHAPES.farOpacity) * past
      let material = shape.get(instance)
      // Art/night-turns (`farAnimal`): the native moving silhouette, dark legs and underside, a middle tone and a band of its coat.
      if (!material) shape.set(instance, (material = farAnimal(e.asset)))
      material.opacity = opacity
      const lit = Math.min(1, Math.max(0, farFlash.value)) * Math.max(0, 1 - metres / FAR_SHAPES.flashByMetres)
      material.color.set(FAR_SHAPES.colour)
      // Round fifteen, step 6: a painted one's shape is a dark of its coat's colour (FAR_SHAPES.coatShare).
      if (coat) material.color.lerp(flashColour.set(coatInk[coat]), FAR_SHAPES.coatShare)
      material.color.lerp(flashColour.set(FAR_SHAPES.flashColour), lit)
      const whole = coat !== null && FAR_LARGE.has(e.asset)
      for (const mesh of meshes(instance)) {
        own.set(mesh, mesh.material)
        mesh.material = material
        if (!whole) continue
        culled.set(mesh, mesh.frustumCulled)
        mesh.frustumCulled = false
      }
    },
  }
}

const flashColour = new Color()
const FAR_LARGE: ReadonlySet<string> = new Set(['animal.triceratops', 'animal.stegosaurus', 'animal.diplodocus', 'animal.apex'])

const MASK = new MeshBasicMaterial({ color: 0xff00ff, fog: false })

/** How the ground lies where a dead one is thrown to (FirstPersonView.lands). */
type Lands = NonNullable<FirstPersonView['lands']>[string]
const easeOut = (t: number): number => 1 - (1 - t) * (1 - t)

/**
 * Round five, step 1 (HIT_READ; stranger H: "a raptor lit red right in front of me was gone in the next frame,
 * with no hit mark and no die sound"): a round that lands is seen to land. The rules lay a killed animal down at
 * once (its death clip held at its end); the drawing flashes the animal the view says a round hit (`struck`), staggers
 * it in the kit's stunned clip rocked back along the shot, and plays a kill's fall on the screen's clock, so it goes
 * down along the shot where it was standing rather than being lying flat under the hands in the next frame.
 * Round thirteen (stranger S: a triceratops shot "showed nothing"): every animal hit and still standing turns its head to
 * you. Round fourteen: a large animal or the big one recoils in Astra's `flinch` (art/answers) before it turns its head.
 * One that the rules have laid where there is room for it (Actor.rests; its `tilt` is there) falls from where it was last seen standing to there.
 */
export function hitRead(): {
  begin(view: FirstPersonView, now: number): void
  /** It lives, and stands so in this frame. */
  stood(e: EntityView, instance: AssetInstance, now: number): void
  place(e: EntityView, instance: AssetInstance, now: number): void
  flash(e: EntityView, instance: AssetInstance, now: number): void
} {
  /** Per animal: when a round last hit it and along which line (from the eye, on the ground), and its fall. */
  const struck = new Map<string, { at: number; x: number; z: number; drawn: boolean; from: { x: number; z: number }; yaw?: number; thrown?: number; lands?: Lands }>()
  interface Stood { readonly at: number; readonly place: Vector3; readonly turn: Quaternion }
  const falls = new Map<string, { at: number; x: number; z: number; thrown?: number; lands?: Lands; stood: Stood }>()
  const upright = new Vector3(0, 1, 0), lies = new Quaternion(), level = new Quaternion(), rested = new Vector3()
  const standing = new Map<string, Stood>()
  const flashed = new WeakMap<AssetInstance, { mesh: Mesh; was: Material | Material[] }[]>()
  const material = new MeshBasicMaterial({ color: HIT_READ.colour, fog: false })
  let eye: Vec3 = { x: 0, y: 0, z: 0 }
  return {
    begin(view, now) {
      eye = view.camera.at
      for (const key of view.struck ?? []) {
        const a = view.entities.find((e) => e.key === key)
        if (!a) continue
        const dx = a.at.x - view.camera.at.x
        const dz = a.at.z - view.camera.at.z
        const d = Math.hypot(dx, dz) || 1
        struck.set(key, { at: now, x: dx / d, z: dz / d, drawn: false, from: { x: a.at.x, z: a.at.z }, ...(view.thrown?.[key] === undefined ? {} : { thrown: view.thrown[key] }), ...(view.lands?.[key] === undefined ? {} : { lands: view.lands[key] }) })
      }
    },
    stood(e, { root }, now) {
      // As its body lies, which is not always the way it faces (Actor.lies).
      standing.set(e.key, { at: now, place: root.position.clone(), turn: new Quaternion().setFromAxisAngle(upright, e.lies ?? root.rotation.y) })
      falls.delete(e.key)
    },
    place(e, instance, now) {
      const { root } = instance
      for (const { mesh, was } of flashed.get(instance) ?? []) mesh.material = was
      flashed.delete(instance)
      const hit = struck.get(e.key)
      if (e.clip !== 'death') {
        this.stood(e, instance, now)
        const into = hit ? now - hit.at : Infinity
        if (hit && hurtPack(e)) return void wounded(instance, hit, into, Math.hypot(hit.from.x - eye.x, hit.from.z - eye.z))
        // Round fourteen (art/answers, "A round lands at frame 0"): a rig with Astra's own flinch recoils over its planted
        // feet for the clip's length and only then turns its head to you; the others stagger in their stunned sag.
        // Round fifteen: its flinch begins as its short flash ends (HIT_READ.recoilFlashSeconds), so the two read in order.
        const recoils = instance.clips.includes('flinch')
        const from = recoils ? HIT_READ.recoilFlashSeconds : 0
        const flinch = recoils ? instance.clipLength('flinch') : instance.clipLength('stunned') * HIT_READ.flinchShare
        const looksFrom = from + (recoils ? flinch : 0)
        if (!hit || into >= looksFrom + HIT_READ.lookSeconds) return
        if (recoils && into >= from && into < from + flinch) instance.setPose('flinch', into - from)
        else if (!recoils && flinch > 0 && into < flinch) {
          instance.setPose('stunned', into)
          const push = HIT_READ.knockMetres * Math.sin((Math.PI * into) / flinch)
          root.position.x += hit.x * push
          root.position.z += hit.z * push
        }
        if (into >= looksFrom) lookBack(e, instance, eye, into - looksFrom)
        return
      }
      let fall = falls.get(e.key)
      const last = standing.get(e.key)
      if (!fall && last !== undefined && now - last.at <= HIT_READ.aliveWithinSeconds) {
        const dx = e.at.x - eye.x
        const dz = e.at.z - eye.z
        const d = Math.hypot(dx, dz) || 1
        fall = hit && now - hit.at <= HIT_READ.aliveWithinSeconds ? { at: last.at, stood: last, x: hit.x, z: hit.z, ...(hit.thrown === undefined ? {} : { thrown: hit.thrown }), ...(hit.lands === undefined ? {} : { lands: hit.lands }) } : { at: last.at, stood: last, x: dx / d, z: dz / d }
        falls.set(e.key, fall)
        standing.delete(e.key)
      }
      if (!fall) return
      const share = Math.min(1, (now - fall.at) / HIT_READ.fallSeconds)
      const length = instance.clipLength('death')
      // The rules' clock runs the death clip as time remaining: its length is standing, 0 is down.
      if (share < 1 && length > 0) instance.setPose('death', length * (1 - HIT_READ.fallsFrom) * (1 - share))
      if (e.tilt !== undefined) {
        const { place, turn } = fall.stood
        root.position.lerpVectors(place, rested.copy(root.position), easeOut(share))
        root.quaternion.slerpQuaternions(turn, level.copy(root.quaternion), easeOut(share))
        return
      }
      // 523: and never through what stands behind it.
      const thrown = (fall.thrown ?? HIT_READ.throwMetres) * easeOut(share)
      root.position.x += fall.x * thrown
      root.position.z += fall.z * thrown
      // 572: down on the ground that is there, and lying as it slopes.
      if (fall.lands !== undefined) {
        const { up, slope } = fall.lands
        root.position.y += up * easeOut(share)
        root.quaternion.premultiply(level.identity().slerp(lies.setFromUnitVectors(upright, new Vector3(-slope.x, 1, -slope.z).normalize()), easeOut(share)))
      }
    },
    flash(e, instance, now) {
      const hit = struck.get(e.key)
      // The rifle's fire pose stands over the line of the shot for AMMO.fireSeconds (found on the print at 4 frames a
      // second, round five), so the flash runs past it, and shows on the first frame drawn once it is over.
      const into = hit ? now - hit.at : Infinity
      // Round fifteen: one with Astra's flinch flashes only as the round lands (HIT_READ.recoilFlashSeconds), then recoils.
      const recoils = instance.clips.includes('flinch')
      // Round sixteen: a pack hunter a round wounds flashes as short, so its stagger is seen in its own colours (TURNED_READ.hurt).
      const hurt = hurtPack(e)
      const lasts = recoils ? HIT_READ.recoilFlashSeconds : hurt ? TURNED_READ.hurt.flashSeconds : AMMO.fireSeconds + HIT_READ.flashSeconds
      if (!hit || (hit.drawn && into >= lasts)) return
      if (recoils || hurt || into >= AMMO.fireSeconds) hit.drawn = true
      const swapped: { mesh: Mesh; was: Material | Material[] }[] = []
      instance.root.traverse((o) => {
        const mesh = o as Mesh
        if (!mesh.isMesh) return
        swapped.push({ mesh, was: mesh.material })
        mesh.material = material
      })
      flashed.set(instance, swapped)
    },
  }
}

/** Round sixteen: a pack hunter a round has met and left living, hurt (the second fight's wound): drawn limping. */
const hurtPack = (e: EntityView): boolean => PACK.has(e.asset) && e.asset !== 'animal.compy' && (e.clip === 'limp' || e.clip === 'limpRun')

/**
 * Round sixteen, step 1 (TURNED_READ.hurt; pack's cold read of its own frames: "nothing says it was hurt rather than missed";
 * art/second-fight's `struck`): `into` seconds after a round wounded it, a pack hunter plays Astra's struck where the round met
 * it, on the heading it had (its recoil, the knee giving, its head turned to the wound, the catch), turning out toward the way
 * the rules run it from `turnOutSeconds`. The rules stand it where the round met it for its stagger (WOUND.staggerSeconds), so it
 * is drawn where they have it. Round eighteen (art/night-bodies, "Night bodies"; round sixteen's 15 m frames: struck is "a dark
 * smear inside the sight's ticks"): met `knockFromMetres` or farther off, it is knocked off its feet onto its side and pushes
 * up into its limp (her `knockdown`, the same length as the stagger), facing the shot throughout, with no turn out.
 */
function wounded(instance: AssetInstance, hit: { x: number; z: number; from: { x: number; z: number }; yaw?: number }, into: number, metres: number): void {
  const H = TURNED_READ.hurt
  const knocked = metres >= H.knockFromMetres && instance.clips.includes('knockdown')
  const clip = knocked ? 'knockdown' : 'struck'
  if (!instance.clips.includes(clip)) return
  const length = instance.clipLength(clip)
  if (into >= length) return
  const { root } = instance
  // It was coming at you when the round met it: its impact heading faces back along the shot.
  hit.yaw ??= Math.atan2(-hit.x, -hit.z)
  const away = root.rotation.y
  instance.setPose(clip, into)
  const out = knocked ? 0 : smooth(clamp01((into - H.turnOutSeconds) / (length - H.turnOutSeconds)))
  root.rotation.y = hit.yaw + wrap(away - hit.yaw) * out
}

/**
 * Round thirteen (HIT_READ.lookSeconds): `into` seconds after a round hit it, an animal turns its head to you (at `eye`),
 * neck and head as WATCH shares the turn, or its skull alone, over the pose its clip gave it.
 */
function lookBack(e: EntityView, instance: AssetInstance, eye: Vec3, into: number): void {
  const head = instance.root.getObjectByName('head') ?? instance.root.getObjectByName('skull')
  if (!head) return
  const neck = instance.root.getObjectByName('neck')
  const share = smooth(Math.min(1, into / HIT_READ.lookInSeconds, (HIT_READ.lookSeconds - into) / HIT_READ.lookOutSeconds))
  const to = { x: eye.x - e.at.x, z: eye.z - e.at.z }
  // Its front is +Z turned by its facing; the turn about Y that brings +Z onto you, in its own frame.
  const across = to.x * Math.cos(e.facing) - to.z * Math.sin(e.facing)
  const along = to.x * Math.sin(e.facing) + to.z * Math.cos(e.facing)
  const most = (WATCH.maxDegrees * Math.PI) / 180
  const turn = Math.min(most, Math.max(-most, Math.atan2(across, along)))
  // From the turn its pose (or WATCH) gave it, toward you by `share`.
  if (neck) {
    neck.rotation.y += (turn * WATCH.neckShare - neck.rotation.y) * share
    head.rotation.y += (turn * (1 - WATCH.neckShare) - head.rotation.y) * share
  } else head.rotation.y += turn * share
}

/**
 * Round thirteen, step 4 (GAIT; R154: a pack's others hold at the frame's edge while one shows itself): the night's walk is
 * the stalk's, its cadence set for the pack's full pace (runners.ts), so drawn by the clock a raptor that waited stood
 * treading on the spot, and one slowed to a trot slid. A pack hunter the view draws walking (`walk`) steps by the ground
 * it covers, at its kind's pace (PACKS.speedWorld) a cycle as drawn, and once it has not moved for GAIT.stillSeconds stands
 * in its idle (so it comes round to you, NOTICE, and looks about, LIFE). Returns the entity as drawn.
 */
export function gait(): { place(e: EntityView, instance: AssetInstance, now: number, follows?: boolean): EntityView } {
  const walked = new Map<string, { x: number; z: number; clip: number; still: number | null; at: number }>()
  return {
    place(e, instance, now, follows = false) {
      if (follows && (e.clip === 'walk' || e.clip === 'limp' || e.clip === 'limpRun') && instance.clips.includes('pace')) return pacing(e, instance, now)
      if (e.clip === 'limp' || e.clip === 'limpRun') return limping(e, instance, now)
      const pace = GAIT.assets.includes(e.asset) ? PACKS[e.asset.slice('animal.'.length) as keyof typeof PACKS].speedWorld : 0
      if (e.clip !== 'walk' || pace === 0) {
        walked.delete(e.key)
        return e
      }
      const was = walked.get(e.key)
      const moved = was ? Math.hypot(e.at.x - was.x, e.at.z - was.z) : 0
      const still = moved > 1e-4 || !was ? null : (was.still ?? now)
      const clip = (was?.clip ?? e.clipTime) + moved / pace
      walked.set(e.key, { x: e.at.x, z: e.at.z, clip, still, at: now })
      if (still !== null && now - still >= GAIT.stillSeconds) {
        const idle = { ...e, clip: 'idle' as const, clipTime: now }
        instance.setPose('idle', now)
        return idle
      }
      instance.setPose('walk', clip)
      return { ...e, clipTime: clip }
    },
  }

  /**
   * Round fourteen, step 3 (art/answers, "Wounded retreat"; the owner: "Wounding them and not killing is a strat"; "They'll
   * retreat quickly."): an animal the view draws going hurt (`limp`) steps Astra's limp by the ground it covers, a stride's
   * share kept from frame to frame; a pack hunter covering ground faster than halfway from its limp's pace to its limping
   * run's goes over to `limpRun` at the same share of the stride, so the weak leg keeps its side. Once it has stood
   * GAIT.stillSeconds it stands in its idle.
   */
  /**
   * Round sixteen (art/second-fight's `pace`): a follower of the second fight walking with you plays Astra's pace by the ground
   * it covers (a second of her clip a metre, at scale 1), its stride's place kept from frame to frame, and once it has stood
   * GAIT.stillSeconds it stands in its idle (and so watches you, `holding`).
   */
  function pacing(e: EntityView, instance: AssetInstance, now: number): EntityView {
    const was = walked.get(e.key)
    const moved = was ? Math.hypot(e.at.x - was.x, e.at.z - was.z) : 0
    const still = moved > 1e-4 || !was ? null : (was.still ?? now)
    const clip = ((was?.clip ?? 0) + moved / e.scale) % instance.clipLength('pace')
    walked.set(e.key, { x: e.at.x, z: e.at.z, clip, still, at: now })
    if (still !== null && now - still >= GAIT.stillSeconds) {
      instance.setPose('idle', now)
      return { ...e, clip: 'idle', clipTime: now }
    }
    instance.setPose('pace', clip)
    return { ...e, clip: 'pace', clipTime: clip }
  }

  function limping(e: EntityView, instance: AssetInstance, now: number): EntityView {
    const was = walked.get(e.key)
    const moved = was ? Math.hypot(e.at.x - was.x, e.at.z - was.z) : 0
    const speed = was && now > was.at ? moved / (now - was.at) : 0
    const still = moved > 1e-4 || !was ? null : (was.still ?? now)
    const runs = instance.clips.includes('limpRun')
    const run = runs ? limpPace(e.asset, 'limpRun') : Infinity
    const clip = runs && speed > (limpPace(e.asset, 'limp') + run) / 2 ? 'limpRun' : 'limp'
    const length = instance.clipLength(clip)
    // `clip` here is the share of a stride, 0 to 1, as the two gaits are cut on the same footfalls.
    const share = ((was?.clip ?? 0) + moved / (e.scale * limpPace(e.asset, clip) * length)) % 1
    walked.set(e.key, { x: e.at.x, z: e.at.z, clip: share, still, at: now })
    if (still !== null && now - still >= GAIT.stillSeconds && instance.clips.includes('idle')) {
      instance.setPose('idle', now)
      return { ...e, clip: 'idle', clipTime: now }
    }
    instance.setPose(clip, share * length)
    return { ...e, clip, clipTime: share * length }
  }
}

/**
 * Round fifteen, step 3 (HURT_GAIT): a large animal or the big one limping sags on its weak hip the harder the further it is
 * from you, on her own weak beat, so what survives of the lurch at 12 pixels is a shape that rocks and dips.
 */
function lurch(e: EntityView, instance: AssetInstance, you: { readonly x: number; readonly z: number }): void {
  if (e.clip !== 'limp' || PACK.has(e.asset)) return
  const length = instance.clipLength('limp')
  if (length <= 0) return
  const far = Math.min(1, Math.max(0, (Math.hypot(e.at.x - you.x, e.at.z - you.z) - HURT_GAIT.fromMetres) / (HURT_GAIT.fullMetres - HURT_GAIT.fromMetres)))
  if (far === 0) return
  const { buckle } = breakdown((e.clipTime / length) % 1)
  const root = instance.root
  root.rotation.z += HURT_GAIT.roll * buckle * far
  root.position.y -= HURT_GAIT.drop * assetSpec(e.asset).size[1] * e.scale * buckle * far
}

/** The ground speed Astra cut each limp for (art/answers): the large animals' wander, or a hunter's own pace once damaged. */
const limpPace = (asset: string, clip: 'limp' | 'limpRun'): number => {
  if (clip === 'limp') return LARGE.wanderSpeed
  const kind = asset.slice('animal.'.length)
  return (kind in SPECIES ? SPECIES[kind as keyof typeof SPECIES].breach.speedWorld : LARGE.wanderSpeed) * SAVE.damagedPace
}

/** Flat ground a drag may cross; water is blocked ground and stops it. */
const CROSSABLE = (asset: string): boolean => asset.startsWith('ground.') && asset !== 'ground.water'

/**
 * art/night-life ("Level and scatter"): what the animals left, once per loose or headline pen, at the
 * first of its broken side bays (never the gate's edge) where the kit's disc is clear of everything
 * standing in the breach's stills (fixtures, doors, gates, plants, blocked ground) and of the discs
 * already taken. The pen's own fence and ground do not count: the spoor lies just outside them. A
 * triceratops' pushed-out grille takes the place of its bay, so that bay's wreck goes.
 */
export function spoorStills(stills: readonly EntityView[], pens: SceneryView['animals'] = []): EntityView[] {
  const taken: { x: number; z: number; r: number }[] = []
  const out: EntityView[] = []
  const replaced = new Set<string>()
  for (const pen of pens) {
    if (pen.state === 'held') continue
    const own = `pen:${pen.pen}:`
    const gate = stills.find((e) => e.key === `${own}gate`)
    const bays = stills.filter((e) => e.key.startsWith(`${own}broken:`) && (gate === undefined || Math.abs(Math.sin((e.facing - gate.facing) / 2)) > 0.1))
    const clear = (at: Vec3, radius: number): boolean =>
      taken.every((d) => Math.hypot(d.x - at.x, d.z - at.z) >= d.r + radius) &&
      stills.every((e) => {
        if (e.key.startsWith(own) || CROSSABLE(e.asset)) return true
        const size = assetSpec(e.asset).size
        if (size[1] * e.scale <= 0.1) return true
        const reach = (e.length ?? Math.max(size[0], size[2]) * e.scale) / 2
        return Math.hypot(e.at.x - at.x, e.at.z - at.z) >= reach + radius
      })
    for (const bay of bays) {
      const placed = spoorPieces(`pen:${pen.pen}`, pen.species, bay.at, bay.facing, clear)
      if (!placed.length) continue
      const [spoor] = placed
      const radius = spoor!.variant === 0 ? 3 : 3.6
      taken.push({ x: spoor!.at.x, z: spoor!.at.z, r: radius })
      if (spoor!.variant === 2) replaced.add(bay.key)
      // Round five, step 6 (art/morning, "Level and lighting"): the keeper's lamp lies lit on its side at the tracks, inside
      // the spoor's own room; its light is gathered with the stills' (createNightLight).
      out.push(...placed, spoorLamp(spoor!))
      break
    }
  }
  return [...stills.filter((e) => !replaced.has(e.key)), ...out]
}
