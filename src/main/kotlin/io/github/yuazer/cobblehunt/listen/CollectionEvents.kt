package io.github.yuazer.cobblehunt.listen

import com.cobblemon.mod.common.api.events.CobblemonEvents as Events
import com.cobblemon.mod.common.api.storage.pc.PCStore
import com.cobblemon.mod.common.entity.pokeball.EmptyPokeBallEntity
import com.cobblemon.mod.common.pokemon.Pokemon
import com.cobblemon.mod.common.trade.TradeParticipant
import io.github.yuazer.cobblehunt.enums.TaskEvent
import io.github.yuazer.cobblehunt.utils.EventVariables
import io.github.yuazer.cobblehunt.utils.NONE
import io.github.yuazer.cobblehunt.utils.putPokemon
import net.minecraft.server.level.ServerPlayer

internal fun CobbleEventsHandler.registerCollectionEvents() {
    watch(Events.THROWN_POKEBALL_HIT) { e ->
        val player = e.pokeBall.owner as? ServerPlayer ?: return@watch
        progress(TaskEvent.BALL_HIT, player.uuid, e.pokemon.pokemon) {
            putBall(e.pokeBall)
            put("%in_battle%", e.pokemon.battleId != null)
        }
    }
    watch(Events.POKEMON_CATCH_RATE) { e ->
        val player = e.thrower as? ServerPlayer ?: return@watch
        progress(TaskEvent.CATCH_RATE, player.uuid, e.pokemonEntity.pokemon) {
            putBall(e.pokeBallEntity)
            put("%in_battle%", e.pokemonEntity.battleId != null)
            put("%catch_rate%", e.catchRate)
        }
    }
    watch(Events.POKE_BALL_CAPTURE_CALCULATED) { e ->
        val player = e.thrower as? ServerPlayer ?: return@watch
        progress(TaskEvent.CAPTURE_RESULT, player.uuid, e.pokemonEntity.pokemon) {
            putBall(e.pokeBallEntity)
            put("%in_battle%", e.pokemonEntity.battleId != null)
            put("%capture_success%", e.captureResult.isSuccessfulCapture)
            put("%capture_critical%", e.captureResult.isCriticalCapture)
            put("%capture_shakes%", e.captureResult.numberOfShakes)
        }
    }
    watch(Events.POKEMON_CAPTURED) { e ->
        progress(TaskEvent.CAPTURE, e.player.uuid, e.pokemon) { putBall(e.pokeBallEntity) }
    }
    watch(Events.STARTER_CHOSEN) { e ->
        progress(TaskEvent.STARTER, e.player.uuid, e.pokemon)
    }
    watch(Events.FOSSIL_REVIVED) { e ->
        progress(TaskEvent.FOSSIL_REVIVED, e.player?.uuid, e.pokemon)
    }
    watch(Events.POKEMON_RELEASED_EVENT_POST) { e ->
        progress(TaskEvent.RELEASE, e.player.uuid, e.pokemon) {
            put("%release_storage%", if (e.storage is PCStore) "pc" else "party")
        }
    }
    watch(Events.POKEMON_GAINED) { e -> progress(TaskEvent.GAINED, e.playerId, e.pokemon) }
    watch(Events.POKEMON_SEEN) { e -> progress(TaskEvent.SEEN, e.playerId, e.pokemon) }
    watch(Events.POKEMON_SCANNED) { e ->
        progress(TaskEvent.SCAN, e.player.uuid, e.scannedPokemonEntityData.pokemon) {
            put("%scan_owned%", e.isOwned)
            put("%scan_disguised%", e.scannedPokemonEntityData.disguise != null)
        }
    }
    watch(Events.POKEDEX_DATA_CHANGED_POST) { e ->
        progress(TaskEvent.POKEDEX_UPDATE, e.playerUUID, e.dataSource.pokemon) {
            put("%dex_progress%", e.knowledge.name.lowercase())
            put("%dex_record_progress%", e.record.knowledge.name.lowercase())
            put("%dex_form%", e.record.formName)
            put("%dex_highest_level%", e.record.highestLevel)
            put("%dex_gender_count%", e.record.getGenders().size)
            put("%dex_seen_shiny%", e.record.hasSeenShinyState(true))
        }
    }
    watch(Events.TRADE_EVENT_POST) { e ->
        // TradeManager.performTrade posts (player1, pokemon2, player2, pokemon1) after the swap.
        val (a, receivedA, b, receivedB) = e
        trade(a, receivedA, b, receivedB)
        if (a.uuid != b.uuid) trade(b, receivedB, a, receivedA)
    }
    watch(Events.COLLECT_EGG) { e ->
        progress(TaskEvent.EGG_COLLECT, e.player.uuid) {
            putPokemon(e.maleParent, "father")
            putPokemon(e.femaleParent, "mother")
            put("%egg_species%", e.egg.species ?: NONE)
            put("%egg_form%", e.egg.form ?: NONE)
            put("%egg_level%", e.egg.level ?: NONE)
            put("%egg_shiny%", e.egg.shiny ?: NONE)
            put("%egg_gender%", e.egg.gender?.name?.lowercase() ?: NONE)
            put("%egg_nature%", e.egg.nature ?: NONE)
            put("%egg_ability%", e.egg.ability ?: NONE)
        }
    }
    watch(Events.HATCH_EGG_POST) { e -> progress(TaskEvent.EGG_HATCH, e.player.uuid, e.pokemon) }
}

private fun EventVariables.putBall(entity: EmptyPokeBallEntity) {
    put("%ball_id%", entity.pokeBall.name.toString())
    put("%ball_name%", entity.pokeBall.name.path)
    put("%ball_ancient%", entity.pokeBall.ancient == true)
}

private fun trade(player: TradeParticipant, received: Pokemon, partner: TradeParticipant, given: Pokemon) {
    progress(TaskEvent.TRADE, player.uuid, received) {
        putPokemon(given, "given")
        put("%trade_partner%", partner.name.string)
        put("%trade_partner_uuid%", partner.uuid.toString())
    }
}
