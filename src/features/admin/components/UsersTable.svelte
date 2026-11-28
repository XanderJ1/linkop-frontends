<script lang="ts">
	import { Badge, UserAvatar, formatDate } from '#lib';

	interface User {
		id: string;
		firstname: string;
		lastname: string;
		email: string;
		role: string;
		phoneNumber: string | null;
		profilePictureUrl: string | null;
		created_at: string;
	}

	interface Props {
		users: User[];
	}

	let { users }: Props = $props();
</script>

<div class="lk-card overflow-hidden">
	<div class="overflow-x-auto">
		<table class="w-full text-left text-sm">
			<thead class="border-b border-lk-black-100 bg-lk-black-50 text-xs text-lk-black-400">
				<tr>
					<th class="px-5 py-3 font-semibold">Person</th>
					<th class="px-5 py-3 font-semibold">Role</th>
					<th class="hidden px-5 py-3 font-semibold md:table-cell">Phone</th>
					<th class="hidden px-5 py-3 font-semibold sm:table-cell">Joined</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-lk-black-100">
				{#each users as user (user.id)}
					<tr class="transition-colors hover:bg-lk-black-50/60">
						<td class="px-5 py-3">
							<div class="flex items-center gap-3">
								<UserAvatar
									firstName={user.firstname}
									lastName={user.lastname}
									photoUrl={user.profilePictureUrl}
									size="sm"
								/>
								<div class="min-w-0">
									<p class="truncate font-semibold">{user.firstname} {user.lastname}</p>
									<p class="truncate text-xs text-lk-black-300">{user.email}</p>
								</div>
							</div>
						</td>
						<td class="px-5 py-3">
							<Badge variant={user.role === 'ADMIN' ? 'accent' : 'default'} size="xs">
								{user.role === 'ADMIN' ? 'Admin' : 'Member'}
							</Badge>
						</td>
						<td class="hidden px-5 py-3 text-lk-black-500 md:table-cell"
							>{user.phoneNumber ?? '—'}</td
						>
						<td class="hidden px-5 py-3 text-lk-black-500 sm:table-cell"
							>{formatDate(user.created_at)}</td
						>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
