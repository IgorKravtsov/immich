import SharedLinkCreateModal from '#lib/modals/SharedLinkCreateModal.svelte';
import { queryClient } from '#lib/queries/client.ts';
import { getUserConfigQuery } from '#lib/queries/config-user.query.ts';
import { factory } from '#test/unit/factories.ts';
import { test } from '#test/unit/fixtures.ts';
import { expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';

const createButton = page.getByRole('button', { name: 'create_link', exact: true });

test('requires a password for locked content', async () => {
  await render(SharedLinkCreateModal, { albumId: crypto.randomUUID(), requirePassword: true, onClose: vi.fn() });

  await expect.element(page.getByText('shared_link_password_required', { exact: true })).toBeVisible();
  await expect.element(createButton).toBeDisabled();

  await page.getByLabelText('password', { exact: true }).fill('secret');

  await expect.element(createButton).toBeEnabled();
});

test('does not require a password for regular content', async () => {
  await render(SharedLinkCreateModal, { albumId: crypto.randomUUID(), onClose: vi.fn() });

  await expect.element(page.getByText('shared_link_password_required', { exact: true })).not.toBeInTheDocument();
  await expect.element(createButton).toBeEnabled();
});

test('saves an empty description and password as null', async ({ settle, api, app }) => {
  const assetIds = [crypto.randomUUID()];
  await queryClient.query(getUserConfigQuery());
  api.on({ createSharedLink: () => ({ status: 201, json: factory.sharedLink() }) });

  await render(SharedLinkCreateModal, { assetIds, onClose: vi.fn() });
  await app.dialogButton('create_link').click();
  await settle();

  expect(api.createSharedLink).toHaveBeenCalledWith({
    body: expect.objectContaining({ assetIds, description: null, password: null }),
  });
});
