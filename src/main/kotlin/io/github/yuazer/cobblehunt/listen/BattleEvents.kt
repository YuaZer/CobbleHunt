package io.github.yuazer.cobblehunt.listen

import com.cobblemon.mod.common.api.battles.model.PokemonBattle
import com.cobblemon.mod.common.api.battles.model.actor.ActorType
import com.cobblemon.mod.common.api.battles.model.actor.BattleActor
import com.cobblemon.mod.common.api.events.CobblemonEvents as Events
import com.cobblemon.mod.common.api.events.battles.BattleFaintedEvent
import com.cobblemon.mod.common.battles.pokemon.BattlePokemon
import com.cobblemon.mod.common.pokemon.Pokemon
import io.github.yuazer.cobblehunt.enums.TaskEvent
import io.github.yuazer.cobblehunt.utils.EventVariables
import io.github.yuazer.cobblehunt.utils.NONE
import io.github.yuazer.cobblehunt.utils.putPokemon
import java.util.UUID

internal fun CobbleEventsHandler.registerBattleEvents() {
    watch(Events.BATTLE_STARTED_POST) { e -> e.battle.count(TaskEvent.BATTLE_START) }
    watch(Events.BATTLE_ENDED) { e -> e.battle.count(TaskEvent.BATTLE_END) }
    watch(Events.BATTLE_VICTORY) { e ->
        // Cobblemon also declares a winner on capture. It is not a battle win for tasks.
        if (e.wasWildCapture) return@watch
        e.battle.count(TaskEvent.BATTLE_WIN, e.winners)
        e.battle.count(TaskEvent.BATTLE_LOSS, e.losers)
    }
    watch(Events.BATTLE_FLEE_ATTEMPT) { e ->
        e.battle.count(TaskEvent.BATTLE_FLEE_ATTEMPT, listOf(e.player))
    }
    watch(Events.BATTLE_FLED) { e -> e.battle.count(TaskEvent.BATTLE_FLED, listOf(e.player)) }
    watch(Events.BATTLE_FAINTED) { e ->
        val defeated = e.killed.actor
        val opponents = defeated.getSide().getOppositeSide().actors.asIterable()
        val pokemon = e.killed.originalPokemon
        // Credit the opposing side, never an ally of the fainted Pokémon or a spectator.
        if (e.battle.isPvW && defeated.type == ActorType.WILD) {
            e.battle.count(TaskEvent.BEAT, opponents, pokemon) { putFaint(e, it) }
        }
        e.battle.count(TaskEvent.BATTLE_KNOCKOUT, opponents, pokemon) { putFaint(e, it) }
        e.battle.count(TaskEvent.BATTLE_FAINT, listOf(defeated), pokemon) { putFaint(e, it) }
    }
    watch(Events.MEGA_EVOLUTION) { e -> e.pokemon.instruction(TaskEvent.MEGA_EVOLUTION) }
    watch(Events.TERASTALLIZATION) { e ->
        e.pokemon.instruction(TaskEvent.TERASTALLIZATION) { put("%tera_type%", e.teraType.name) }
    }
    watch(Events.ZPOWER_USED) { e -> e.pokemon.instruction(TaskEvent.Z_MOVE) }
    watch(Events.FORME_CHANGE) { e ->
        e.pokemon.instruction(TaskEvent.FORM_CHANGE) { put("%new_form%", e.formeName) }
    }
}

private fun BattlePokemon.instruction(type: TaskEvent, details: EventVariables.() -> Unit = {}) {
    actor.battle.count(type, listOf(actor), effectedPokemon) { details() }
}

private fun PokemonBattle.count(
    type: TaskEvent,
    participants: Iterable<BattleActor> = actors,
    pokemon: Pokemon? = null,
    details: EventVariables.(UUID) -> Unit = {}
) {
    for (id in participants.flatMap { it.getPlayerUUIDs() }.distinct()) {
        progress(type, id, pokemon) {
            put("%battle_id%", battleId.toString())
            put("%battle_type%", when {
                isPvW -> "pvw"
                isPvP -> "pvp"
                isPvN -> "pvn"
                else -> "other"
            })
            put("%battle_format%", format.battleType.name)
            put("%battle_generation%", format.gen)
            put("%battle_turn%", turn)
            put("%battle_seconds%", time)
            put("%battle_player_count%", playerUUIDs.distinct().size)
            put("%battle_result%", endResult?.name?.lowercase() ?: NONE)
            put("%battle_won%", winners.any { id in it.getPlayerUUIDs() })
            put("%battle_lost%", losers.any { id in it.getPlayerUUIDs() })
            put("%battle_forfeited%", forfeitedBy?.getPlayerUUIDs()?.contains(id) == true)
            val actor = getActor(id)
            put("%team_size%", actor?.pokemonList?.size ?: 0)
            put("%team_alive%", actor?.pokemonList?.count { it.health > 0 } ?: 0)
            val opponents = actor?.getSide()?.getOppositeSide()?.actors.orEmpty()
            put("%opponent_count%", opponents.size)
            put("%opponent_name%", opponents.singleOrNull()?.getName()?.string ?: NONE)
            if (isPvW && pokemon == null) {
                opponents.singleOrNull()?.pokemonList?.singleOrNull()?.let { putPokemon(it.originalPokemon) }
            }
            details(id)
        }
    }
}

private fun EventVariables.putFaint(event: BattleFaintedEvent, playerId: UUID) {
    val origin = event.context.origin
    put("%faint_cause%", event.context.id)
    put("%faint_cause_type%", event.context.type.name.lowercase())
    put("%faint_actor_type%", event.killed.actor.type.name.lowercase())
    put("%faint_has_source%", origin != null)
    put("%faint_source_mine%", origin?.actor?.getPlayerUUIDs()?.contains(playerId) == true)
    if (origin != null) putPokemon(origin.originalPokemon, "source")
}
