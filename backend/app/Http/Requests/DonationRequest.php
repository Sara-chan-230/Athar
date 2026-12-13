<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class DonationRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'campaignId' => ['required', 'integer', 'exists:campaigns,id'],
            'campaignCity' => ['nullable', 'string'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'donorName' => ['nullable', 'string', 'max:255'],
            'donorEmail' => ['nullable', 'email', 'max:255'],
        ];
    }
}
