package io.github.yuazer.cobblehunt.listen

import com.cobblemon.mod.common.api.Priority
import com.cobblemon.mod.common.api.events.Cancelable
import com.cobblemon.mod.common.api.reactive.Observable
import com.cobblemon.mod.common.api.reactive.ObservableSubscription
import com.cobblemon.mod.common.pokemon.Pokemon
import io.github.yuazer.cobblehunt.api.TaskApi
import io.github.yuazer.cobblehunt.enums.TaskEvent
import io.github.yuazer.cobblehunt.utils.EventVariables
import io.github.yuazer.cobblehunt.utils.putPlayer
import io.github.yuazer.cobblehunt.utils.putPokemon
import org.bukkit.Bukkit
import java.util.UUID

object CobbleEventsHandler {
    private val subscriptions = mutableListOf<ObservableSubscription<*>>()

    fun register() {
        if (subscriptions.isNotEmpty()) return
        registerCollectionEvents()
        registerTrainingEvents()
        registerBattleEvents()
        registerWorldEvents()
    }

    fun unregister() {
        subscriptions.forEach { it.unsubscribe() }
        subscriptions.clear()
    }

    internal fun <T> watch(source: Observable<T>, handler: (T) -> Unit) {
        // Cobblemon dispatches HIGHEST first. Let other mods cancel or adjust values first.
        subscriptions += source.subscribe(Priority.LOWEST) { event ->
            if (event !is Cancelable || !event.isCanceled) handler(event)
        }
    }
}

/** The credited player need not own the Pokémon (e.g. scanning, fishing, defeating a wild Pokémon). */
internal fun progress(
    type: TaskEvent,
    playerId: UUID?,
    pokemon: Pokemon? = null,
    details: EventVariables.() -> Unit = {}
) {
    val player = Bukkit.getPlayer(playerId ?: return) ?: return
    TaskApi.countEvent(player.name, type) {
        putPlayer(player)
        if (pokemon != null) putPokemon(pokemon)
        details()
    }
}

internal fun owned(type: TaskEvent, pokemon: Pokemon, details: EventVariables.() -> Unit = {}) =
    progress(type, pokemon.getOwnerUUID(), pokemon, details)
