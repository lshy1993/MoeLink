<template>
<div class="site-page">
    <div class="inset-container">
        <header class="pagehead">
            <h1>{{ $t('links.adTitle') }}</h1>
            <small>{{ $t('links.adSubtitle') }}</small>
        </header>
        <article class="section whitebox">
            <h3>{{ $t('links.friends.title') }}</h3>
            <aside>
                <time>{{ $t('links.friends.date') }}</time>
            </aside>
            <h4>{{ $t('links.friends.personalSites') }}</h4>
            <ul>
                <li>{{ $t('links.friends.meowAlien') }}{{ $t('links.colon') }}<a href="http://meowalienowo.github.io" :title="$t('links.friends.homepageTitle')">http://meowalienowo.github.io</a></li>
                <li>{{ $t('links.friends.luckyLuigi') }}{{ $t('links.colon') }}<a href="http://lshy1993.github.io">http://lshy1993.github.io</a></li>
			</ul>
            <h4>{{ $t('links.friends.linksHeading') }}</h4>
            <ul>
                <li>aaaaaaaaaaaaaaaaaa</li>
            </ul>
        </article>
        <article class="section whitebox">
            <h3>{{ $t('links.assets.title') }}</h3>
            <aside>
                <time>{{ $t('links.assets.date') }}</time>
            </aside>
            <ul>
                <li>{{ $t('links.assets.maoudamashii') }}{{ $t('links.colon') }}<a href="http://maoudamashii.jokersounds.com/">http://maoudamashii.jokersounds.com/</a></li>
                <li>{{ $t('links.assets.rengokuTeien') }}{{ $t('links.colon') }}<a href="http://www.rengoku-teien.com/">http://www.rengoku-teien.com/</a></li>
                <li>時の迷い人：<a href="http://timelessberry.com/">http://timelessberry.com/</a></li>
                <li>甘茶の音楽工房：<a href="http://amachamusic.chagasi.com/">http://amachamusic.chagasi.com/</a></li>
                <li>音楽工房夢見月：<a href="http://www.yumemiduki.jp/">http://www.yumemiduki.jp/</a></li>
            </ul>
            <div class="pageTopLink">
                <a href="#globalEffect" title="PAGETOP">PAGETOP</a>
            </div>
		</article>
    </div>
</div>
</template>

<script>
export default {
    name: 'FriendLink',
    data(){
        return {
            
        }
    }
}
</script>

<style lang="scss">
@import "./style/site.scss";
</style>
