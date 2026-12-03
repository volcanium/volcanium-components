import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import MultiSelect from './MultiSelect';
import { Container } from './Container';

const OPTIONS = [
  { label: 'Camille Martin (camille@exemple.fr)', value: 'u1' },
  { label: 'Élodie Bernard (elodie@exemple.fr)', value: 'u2' },
  { label: 'Hugo Petit (hugo@exemple.fr)', value: 'u3' },
  { label: 'Inès Robert (ines@exemple.fr)', value: 'u4' },
  { label: 'Léo Richard (leo@exemple.fr)', value: 'u5' },
  { label: 'Zoé Durand (zoe@exemple.fr)', value: 'u6' },
];

const meta: Meta<typeof MultiSelect> = {
  title: 'UI/MultiSelect',
  component: MultiSelect,
  tags: ['autodocs'],
  argTypes: {
    onChange: { action: 'changed' },
    placeholder: { control: 'text' },
    max: { control: 'number' },
    disabled: { control: 'boolean' },
    searchable: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div style={{ minHeight: '360px', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', paddingTop: '2rem', width: '420px' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof MultiSelect>;

function Controlled(args: Parameters<typeof MultiSelect>[0]) {
  const [value, setValue] = useState<unknown[]>(args.value ?? []);
  return <MultiSelect {...args} value={value} onChange={setValue} />;
}

export const Default: Story = {
  render: (args) => <Controlled {...args} />,
  args: { placeholder: 'Choisir des joueurs', options: OPTIONS },
};

export const Searchable: Story = {
  render: (args) => <Controlled {...args} />,
  args: { placeholder: 'Rechercher un joueur', options: OPTIONS, searchable: true, value: ['u2', 'u4'] },
};

export const WithMax: Story = {
  render: (args) => <Controlled {...args} />,
  args: { placeholder: '3 joueurs maximum', options: OPTIONS, searchable: true, max: 3, value: ['u1'] },
};

export const WithLabel: Story = {
  render: (args) => <Controlled {...args} />,
  args: { placeholder: 'Choisir des joueurs', label: 'Joueurs ciblés', options: OPTIONS, searchable: true },
  decorators: [
    (Story) => (
      <Container title="Avec libellé">
        <Story />
      </Container>
    ),
  ],
};

export const Disabled: Story = {
  render: (args) => <Controlled {...args} />,
  args: { options: OPTIONS, value: ['u1', 'u3'], disabled: true },
};
