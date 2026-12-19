package io.github.yuazer.cobblehunt.listen

import com.cobblemon.mod.common.api.events.CobblemonEvents as Events
import com.cobblemon.mod.common.api.events.pokemon.HeldItemEvent
import com.cobblemon.mod.common.api.item.HealingSource
import com.cobblemon.mod.common.api.moves.MoveTemplate
import com.cobblemon.mod.common.api.pokemon.evolution.Evolution
import com.cobblemon.mod.common.api.pokemon.stats.ItemEvSource
import io.github.yuazer.cobblehunt.enums.TaskEvent
import io.github.yuazer.cobblehunt.utils.EventVariables
import io.github.yuazer.cobblehunt.utils.NONE
import io.github.yuazer.cobblehunt.utils.itemId
import io.github.yuazer.cobblehunt.utils.putPokemon
import net.minecraft.world.item.Item

internal fun CobbleEventsHandler.registerTrainingEvents() {
    watch(Events.LEVEL_UP_EVENT) { e ->
        // Cobblemon assigns Pokémon.level *after* this callback.
        owned(TaskEvent.LEVEL_UP, e.pokemon) { putLevels(e.oldLevel, e.newLevel) }
    }
    watch(Events.EXPERIENCE_GAINED_EVENT_POST) { e ->
        if (e.experience <= 0) return@watch
        owned(TaskEvent.EXPERIENCE, e.pokemon) {
            putLevels(e.previousLevel, e.currentLevel)
            putExperience(e.experience, e.learnedMoves)
            put("%exp_source%", when {
                e.source.isBattle() -> "battle"
                e.source.isInteraction() -> "candy"
                e.source.isCommand() -> "command"
                e.source.isSidemod() -> "sidemod"
                else -> "other"
            })
        }
    }
    watch(Events.EXPERIENCE_CANDY_USE_POST) { e ->
        progress(TaskEvent.EXPERIENCE_CANDY, e.player.uuid, e.pokemon) {
            val result = e.experienceResult
            putLevels(result.oldLevel, result.newLevel)
            putExperience(result.experienceAdded, result.newMoves)
            put("%candy_id%", e.item.itemId())
        }
    }
    watch(Events.EV_GAINED_EVENT_POST) { e ->
        // EVs.add also emits when capped or when a berry reduces EVs.
        if (e.amount == 0) return@watch
        val type = if (e.amount > 0) TaskEvent.EV_GAIN else TaskEvent.EV_LOSS
        owned(type, e.source.pokemon) {
            put("%ev_stat%", e.stat.identifier.path)
            put("%ev_amount%", e.amount)
            put("%ev_source%", when {
                e.source.isBattle() -> "battle"
                e.source.isInteraction() -> "item"
                e.source.isSidemod() -> "sidemod"
                else -> "other"
            })
            put("%ev_item%", (e.source as? ItemEvSource)?.stack?.itemId() ?: NONE)
        }
    }
    watch(Events.HYPER_TRAINED_IV_POST) { e ->
        owned(TaskEvent.HYPER_TRAIN, e.pokemon) {
            put("%iv_stat%", e.stat.identifier.path)
            put("%iv_value%", e.value)
        }
    }
    watch(Events.EVOLUTION_ACCEPTED) { e ->
        owned(TaskEvent.EVOLVE_PRE, e.pokemon) { putEvolution(e.evolution) }
    }
    watch(Events.EVOLUTION_COMPLETE) { e ->
        owned(TaskEvent.EVOLVE_POST, e.pokemon) {
            putEvolution(e.evolution)
            putPokemon(e.sourcePokemon, "before")
        }
    }
    watch(Events.FRIENDSHIP_UPDATED) { e ->
        val old = e.pokemon.friendship
        if (old == e.newFriendship) return@watch
        owned(TaskEvent.FRIENDSHIP, e.pokemon) {
            put("%old_friendship%", old)
            put("%new_friendship%", e.newFriendship)
            put("%friendship_change%", e.newFriendship - old)
            put("%friendship_earned%", e.earned)
        }
    }
    watch(Events.FULLNESS_UPDATED) { e ->
        val old = e.pokemon.currentFullness
        if (old == e.newFullness) return@watch
        owned(TaskEvent.FULLNESS, e.pokemon) {
            put("%old_fullness%", old)
            put("%new_fullness%", e.newFullness)
            put("%fullness_change%", e.newFullness - old)
        }
    }
    watch(Events.POKEMON_FAINTED) { e ->
        owned(TaskEvent.FAINT, e.pokemon) { put("%faint_timer%", e.faintedTimer) }
    }
    watch(Events.POKEMON_HEALED) { e ->
        owned(TaskEvent.HEAL, e.pokemon) {
            put("%heal_amount%", e.amount)
            put("%heal_full%", e.isFullHeal())
            put("%heal_source%", when (val source = e.source) {
                HealingSource.Force -> "force"
                is Item -> source.itemId()
                else -> "other"
            })
        }
    }
    watch(Events.POKEMON_NICKNAMED) { e ->
        val old = e.pokemon.nickname?.string
        if (old == e.nicknameString) return@watch
        progress(TaskEvent.NICKNAME, e.player.uuid, e.pokemon) {
            put("%old_nickname%", old ?: NONE)
            put("%new_nickname%", e.nicknameString ?: NONE)
        }
    }
    watch(Events.POKEMON_ASPECTS_CHANGED) { e ->
        progress(TaskEvent.ASPECTS_CHANGE, e.ownerId, e.pokemon)
    }
    watch(Events.HELD_ITEM_POST) { itemChanged(TaskEvent.HELD_ITEM, it) }
    watch(Events.COSMETIC_ITEM_POST) { itemChanged(TaskEvent.COSMETIC_ITEM, it) }
    watch(Events.SHOULDER_MOUNT) { e ->
        progress(TaskEvent.SHOULDER_MOUNT, e.player.uuid, e.pokemon) {
            put("%shoulder_side%", if (e.isLeft) "left" else "right")
        }
    }
    watch(Events.RIDE_EVENT_POST) { e ->
        if (e.player.vehicle !== e.pokemon) return@watch
        progress(TaskEvent.RIDE, e.player.uuid, e.pokemon.pokemon) {
            put("%ride_passengers%", e.pokemon.passengers.size)
            put("%ride_first%", e.pokemon.firstPassenger === e.player)
        }
    }
    // Applied once when the first passenger mounts, not on every stamina tick.
    watch(Events.RIDE_EVENT_APPLY_STAMINA) { e ->
        progress(TaskEvent.RIDE_DRIVER, e.player.uuid, e.pokemon.pokemon) {
            put("%ride_stamina%", e.rideStamina)
            put("%ride_infinite%", e.isInfiniteStamina())
        }
    }
    watch(Events.POKEMON_SENT_POST) { e ->
        owned(TaskEvent.SENT, e.pokemon) {
            put("%sent_dimension%", e.level.dimension().location().toString())
            put("%sent_x%", e.position.x)
            put("%sent_y%", e.position.y)
            put("%sent_z%", e.position.z)
            put("%in_battle%", e.pokemonEntity.battleId != null)
        }
    }
    watch(Events.POKEMON_RECALL_POST) { e ->
        owned(TaskEvent.RECALL, e.pokemon) { put("%recall_had_entity%", e.oldEntity != null) }
    }
}

private fun EventVariables.putLevels(old: Int, new: Int) {
    put("%old_level%", old)
    put("%new_level%", new)
    put("%levels_gained%", new - old)
}

private fun EventVariables.putExperience(amount: Int, moves: Set<MoveTemplate>) {
    put("%exp_gained%", amount)
    put("%new_move_count%", moves.size)
    put("%new_moves%", moves.map { it.name }.sorted().joinToString(","))
}

private fun EventVariables.putEvolution(evolution: Evolution) {
    put("%evolution_id%", evolution.id)
    put("%evolution_optional%", evolution.optional)
    put("%evolution_consumes_item%", evolution.consumeHeldItem)
    put("%evolution_target%", evolution.result.species ?: NONE)
}

private fun itemChanged(type: TaskEvent, e: HeldItemEvent.Post) {
    if (e.received.isEmpty && e.returned.isEmpty) return
    owned(type, e.pokemon) {
        put("%received_item%", e.received.itemId())
        put("%returned_item%", e.returned.itemId())
        put("%item_decremented%", e.decremented)
        put("%item_action%", when {
            e.received.isEmpty -> "remove"
            e.returned.isEmpty -> "equip"
            else -> "swap"
        })
    }
}
