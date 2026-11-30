<template>
    <div id="animated-number-demo">
        <input v-model.number="number" type="number" step="20">
        <p>{{ animatedNumber }}</p>
    </div>
</template>

<script lang="ts">
import { defineComponent, markRaw } from 'vue';
import * as TWEEN from '@tweenjs/tween.js';

export default defineComponent({
    name: 'majtest',
    data() {
        return {
            number: 0,
            tweenedNumber: 0,
            // tween.js 25 不再自动把 tween 加到全局 Group，需要显式 Group
            tweenGroup: markRaw(new TWEEN.Group())
        }
    },
    methods: {
        foo() {
            console.log('foo');
        }
    },
    computed: {
        animatedNumber(): string {
            return this.tweenedNumber.toFixed(0);
        }
    },
    watch: {
        number(newValue: number) {
            const animate = () => {
                requestAnimationFrame(animate);
                this.tweenGroup.update();
            };

            new TWEEN.Tween({ x: 0 }, this.tweenGroup)
                .to({ x: 200 }, 1000)
                .onUpdate((object: { x: number }) => {
                    console.log(object.x);
                    this.tweenedNumber = object.x;
                })
                .start();

            animate();
        }
    }
});
</script>

<style></style>
